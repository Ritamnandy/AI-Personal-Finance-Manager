import { randomUUID } from "node:crypto";
import { AIMessage, HumanMessage, type BaseMessage } from "@langchain/core/messages";
import { createFinanceGraph } from "./graph/agent.graph.js";
import { MemoryService } from "./memory/memory.service.js";
import { redactConfirmCodes } from "./memory/history.redact.js";
import { ProposalService } from "./actions/proposal.service.js";
import { renderPreview } from "./actions/preview.render.js";
import { auditService, type AuditService } from "./audit/audit.service.js";
import { containsCredentials, parseConfirmation } from "./guards/input.guard.js";
import type { PendingAction, StoredPendingAction } from "./actions.types.js";
import { transactionService } from "../services/transaction/transaction.service.js";
import { budgetService } from "../services/budget/budget.service.js";
import { transactionValidation } from "../validators/transaction.validate.js";
import { budgetValidation } from "../validators/budget.validate.js";
import { metrics } from "../observability/metrics.js";
import { withTrace } from "../observability/tracing.js";
import { logger } from "../observability/logger.js";
import { captureError } from "../observability/error-tracking.js";
import { ApiError } from "../utils/apiError.js";

const MODEL_DEADLINE_MS = 25_000;
const CONFIRMATION_TTL_MS = 10 * 60_000;

function contentText ( message: BaseMessage | undefined )
{
    if ( !message ) return "I could not produce a response. Please try again.";
    if ( typeof message.content === "string" ) return message.content;
    return message.content.map( ( part ) => typeof part === "string" ? part : "text" in part ? part.text : "" ).join( "" );
}

export class AiService
{
    constructor (
        private readonly memory = new MemoryService(),
        private readonly proposals = new ProposalService(),
        private readonly audit: AuditService = auditService,
    ) { }

    private async execute ( action: PendingAction, userId: string )
    {
        if ( action.userId !== userId ) throw ApiError.forbidden( "Confirmation does not match the authenticated user" );
        switch ( action.kind )
        {
            case "create_transaction": {
                const input = transactionValidation.create.parse( action.args );
                return transactionService.create( userId, input );
            }
            case "update_transaction": {
                const input = transactionValidation.update.parse( action.input );
                return transactionService.update( userId, action.transactionId, input );
            }
            case "delete_transaction":
                await transactionService.delete( userId, action.transactionId );
                return { deleted: true };
            case "create_budget": {
                const input = budgetValidation.create.parse( action.args );
                return budgetService.create( userId, input );
            }
        }
    }

    async chat ( userId: string, message: string, conversationId?: string )
    {
        const started = process.hrtime.bigint();
        return withTrace( conversationId ?? randomUUID(), async () =>
        {
            try
            {
                if ( containsCredentials( message ) )
                {
                    await this.audit.record( { userId, event: "blocked_input", conversationId } );
                    throw ApiError.badRequest( "Do not send passwords, access tokens, or API credentials to the finance assistant" );
                }
                const context = await this.memory.begin( userId, message, conversationId );
                await this.memory.append( context.id, "USER", message );

                const confirmation = parseConfirmation( message );
                if ( confirmation.kind === "valid" )
                {
                    const action = await this.memory.claim( userId, context.id, confirmation.token );
                    if ( !action )
                    {
                        await this.audit.record( { userId, event: "rejected_confirmation", conversationId: context.id } );
                        const response = "That confirmation is invalid, expired, or already used. No change was made.";
                        await this.memory.append( context.id, "ASSISTANT", response );
                        return { conversationId: context.id, response };
                    }
                    await this.audit.record( { userId, event: "confirmed", conversationId: context.id, kind: action.kind, action } );
                    try
                    {
                        const result = await this.execute( action, userId );
                        await this.audit.record( { userId, event: "executed", conversationId: context.id, kind: action.kind, action } );
                        const response = `Confirmed and completed. Result: ${ JSON.stringify( result ) }`;
                        await this.memory.append( context.id, "ASSISTANT", response, "action_completed" );
                        return { conversationId: context.id, response };
                    } catch ( error )
                    {
                        captureError( error, { operation: "ai.confirmed_action" } );
                        await this.audit.record( { userId, event: "failed", conversationId: context.id, kind: action.kind, action } );
                        const response = "I couldn't complete the confirmed action. No sensitive error details are available in chat.";
                        await this.memory.append( context.id, "ASSISTANT", response, "action_failed" );
                        return { conversationId: context.id, response };
                    }
                }
                if ( confirmation.kind === "malformed" )
                {
                    const response = "Confirmation format is invalid. Use the exact `CONFIRM <token>` code from the pending action.";
                    await this.memory.append( context.id, "ASSISTANT", response );
                    return { conversationId: context.id, response };
                }

                const pending: PendingAction[] = [];
                const graph = createFinanceGraph( userId, pending );
                // Confirmation codes are redacted so the model can never see or repeat a live code.
                const history = context.history.map( ( row ) => row.role === "USER"
                    ? new HumanMessage( redactConfirmCodes( row.content ) )
                    : new AIMessage( redactConfirmCodes( row.content ) ) );
                const result = await graph.invoke(
                    { messages: [ ...history, new HumanMessage( message ) ], userId, conversationId: context.id },
                    { recursionLimit: 12, signal: AbortSignal.timeout( MODEL_DEADLINE_MS ) },
                );
                let response = contentText( result.messages.at( -1 ) );
                let metadata: StoredPendingAction | undefined;
                let responseType: string | undefined;

                if ( pending.length === 1 )
                {
                    const proposed = pending[ 0 ]!;
                    try
                    {
                        // Validate + snapshot BEFORE asking the user to confirm; the preview is built by the server, not the LLM.
                        const preview = await this.proposals.prepare( userId, proposed );
                        const token = randomUUID();
                        metadata = { ...proposed, token, expiresAt: new Date( Date.now() + CONFIRMATION_TTL_MS ).toISOString(), preview };
                        responseType = "confirmation_required";
                        response = renderPreview( preview, token );
                        await this.audit.record( { userId, event: "proposed", conversationId: context.id, kind: proposed.kind, action: proposed } );
                    } catch ( error )
                    {
                        if ( !( error instanceof ApiError ) && !( error instanceof Error && error.name === "ZodError" ) ) throw error;
                        logger.warn( { userId, conversationId: context.id, kind: proposed.kind }, "Pending action rejected at proposal time" );
                        response = "I couldn't prepare that change: the record wasn't found in your account or some details are invalid. No change was made.";
                    }
                } else if ( pending.length > 1 )
                {
                    response = "I prepared multiple changes, but for safety please request and confirm one change at a time. No changes were made.";
                }
                await this.memory.append( context.id, "ASSISTANT", response, responseType, metadata );
                return { conversationId: context.id, response };
            } catch ( error )
            {
                captureError( error, { operation: "ai.chat" } );
                throw error;
            } finally
            {
                metrics.ai( Number( process.hrtime.bigint() - started ) / 1e6 );
                logger.info( { userId, conversationId, elapsedMs: Number( process.hrtime.bigint() - started ) / 1e6 }, "AI request completed" );
            }
        } );
    }
}
export const aiService = new AiService();
