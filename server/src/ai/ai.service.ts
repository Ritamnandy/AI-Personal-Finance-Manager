import { randomUUID } from "node:crypto";
import {
    AIMessage,
    HumanMessage,
    type BaseMessage,
} from "@langchain/core/messages";
import { createFinanceGraph } from "./graph/agent.graph.js";
import { MemoryService } from "./memory/memory.service.js";
import { redactConfirmCodes } from "./memory/history.redact.js";
import { ProposalService } from "./actions/proposal.service.js";
import { renderPreview } from "./actions/preview.render.js";
import { auditService, type AuditService } from "./audit/audit.service.js";
import {
    containsCredentials,
    parseConfirmation,
} from "./guards/input.guard.js";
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
import { toolProgressMessage } from "./graph/tool-progress.js";

const MODEL_DEADLINE_MS = 25_000;
const CONFIRMATION_TTL_MS = 10 * 60_000;

type ChatOptions = {
    onToolProgress?: (message: string) => void;
    signal?: AbortSignal;
};

function contentText(message: BaseMessage | undefined) {
    if (!message) return "I could not produce a response. Please try again.";
    if (typeof message.content === "string") return message.content;
    return message.content
        .map((part) =>
            typeof part === "string" ? part : "text" in part ? part.text : "",
        )
        .join("");
}

function publicMessage(row: {
    id: string;
    role: string;
    content: string;
    responseType: string | null;
    metadata: unknown;
    createdAt: Date;
}) {
    return {
        id: row.id,
        role: row.role,
        content: row.content,
        responseType: row.responseType ?? "TEXT",
        metadata:
            row.metadata && typeof row.metadata === "object"
                ? row.metadata
                : {},
        createdAt: row.createdAt,
    };
}

export class AiService {
    constructor(
        private readonly memory = new MemoryService(),
        private readonly proposals = new ProposalService(),
        private readonly audit: AuditService = auditService,
    ) {}

    private async execute(action: PendingAction, userId: string) {
        if (action.userId !== userId)
            throw ApiError.forbidden(
                "Confirmation does not match the authenticated user",
            );
        switch (action.kind) {
            case "create_transaction":
                return transactionService.create(
                    userId,
                    transactionValidation.create.parse(action.args),
                );
            case "update_transaction":
                return transactionService.update(
                    userId,
                    action.transactionId,
                    transactionValidation.update.parse(action.input),
                );
            case "delete_transaction":
                await transactionService.delete(userId, action.transactionId);
                return { deleted: true, transactionId: action.transactionId };
            case "create_budget":
                return budgetService.create(
                    userId,
                    budgetValidation.create.parse(action.args),
                );
        }
    }

    private mutationMetadata(
        action: PendingAction,
        result: unknown,
    ): Record<string, unknown> {
        const id =
            result &&
            typeof result === "object" &&
            "id" in result &&
            typeof result.id === "string"
                ? result.id
                : undefined;
        return {
            mutated: true,
            actionKind: action.kind,
            ...(action.kind.includes("transaction") && id
                ? { transactionId: id }
                : {}),
            ...(action.kind === "create_budget" && id ? { budgetId: id } : {}),
        };
    }

    async chat(
        userId: string,
        message: string,
        conversationId?: string,
        options: ChatOptions = {},
    ) {
        const started = process.hrtime.bigint();
        return withTrace(conversationId ?? randomUUID(), async () => {
            try {
                if (containsCredentials(message)) {
                    await this.audit.record({
                        userId,
                        event: "blocked_input",
                        ...(conversationId ? { conversationId } : {}),
                    });
                    throw ApiError.badRequest(
                        "Do not send passwords, access tokens, or API credentials to the finance assistant",
                    );
                }
                const context = await this.memory.begin(
                    userId,
                    message,
                    conversationId,
                );
                await this.memory.append(context.id, "USER", message);

                const confirmation = parseConfirmation(message);
                if (confirmation.kind === "valid") {
                    const action = await this.memory.claim(
                        userId,
                        context.id,
                        confirmation.token,
                    );
                    if (!action) {
                        await this.audit.record({
                            userId,
                            event: "rejected_confirmation",
                            conversationId: context.id,
                        });
                        const row = await this.memory.append(
                            context.id,
                            "ASSISTANT",
                            "That confirmation is invalid, expired, or already used. No change was made.",
                        );
                        return {
                            conversationId: context.id,
                            message: publicMessage(row),
                        };
                    }
                    await this.audit.record({
                        userId,
                        event: "confirmed",
                        conversationId: context.id,
                        kind: action.kind,
                        action,
                    });
                    try {
                        const result = await this.execute(action, userId);
                        await this.audit.record({
                            userId,
                            event: "executed",
                            conversationId: context.id,
                            kind: action.kind,
                            action,
                        });
                        const row = await this.memory.append(
                            context.id,
                            "ASSISTANT",
                            "Confirmed and completed.",
                            "TRANSACTION_CONFIRMATION",
                            this.mutationMetadata(action, result),
                        );
                        return {
                            conversationId: context.id,
                            message: publicMessage(row),
                        };
                    } catch (error) {
                        captureError(error, {
                            operation: "ai.confirmed_action",
                        });
                        await this.audit.record({
                            userId,
                            event: "failed",
                            conversationId: context.id,
                            kind: action.kind,
                            action,
                        });
                        const row = await this.memory.append(
                            context.id,
                            "ASSISTANT",
                            "I couldn't complete the confirmed action. No sensitive error details are available in chat.",
                            "TEXT",
                            { isError: true },
                        );
                        return {
                            conversationId: context.id,
                            message: publicMessage(row),
                        };
                    }
                }
                if (confirmation.kind === "malformed") {
                    const row = await this.memory.append(
                        context.id,
                        "ASSISTANT",
                        "Confirmation format is invalid. Use the exact `CONFIRM <token>` code from the pending action.",
                    );
                    return {
                        conversationId: context.id,
                        message: publicMessage(row),
                    };
                }

                const pending: PendingAction[] = [];
                const [baseCurrency] = await Promise.all([
                    this.memory.baseCurrency(userId),
                ]);
                const graph = createFinanceGraph(userId, pending, baseCurrency);
                const history = context.history.map((row) =>
                    row.role === "USER"
                        ? new HumanMessage(redactConfirmCodes(row.content))
                        : new AIMessage(redactConfirmCodes(row.content)),
                );
                const graphInput = {
                    messages: [...history, new HumanMessage(message)],
                    userId,
                    conversationId: context.id,
                };
                const graphSignal = options.signal
                    ? AbortSignal.any([
                          options.signal,
                          AbortSignal.timeout(MODEL_DEADLINE_MS),
                      ])
                    : AbortSignal.timeout(MODEL_DEADLINE_MS);
                let result: Awaited<ReturnType<typeof graph.invoke>>;

                if (options.onToolProgress) {
                    const stream = await graph.stream(graphInput, {
                        recursionLimit: 12,
                        signal: graphSignal,
                        streamMode: ["tools", "values"],
                    });
                    let streamedResult:
                        Awaited<ReturnType<typeof graph.invoke>> | undefined;

                    for await (const [mode, chunk] of stream) {
                        if (mode === "tools") {
                            const toolEvent = chunk as {
                                event?: string;
                                name?: string;
                            };
                            if (
                                toolEvent.event === "on_tool_start" &&
                                toolEvent.name
                            ) {
                                options.onToolProgress(
                                    toolProgressMessage(toolEvent.name),
                                );
                            }
                        } else if (mode === "values") {
                            streamedResult = chunk as Awaited<
                                ReturnType<typeof graph.invoke>
                            >;
                        }
                    }

                    if (!streamedResult) {
                        throw new Error("AI graph returned no final state");
                    }
                    result = streamedResult;
                } else {
                    result = await graph.invoke(graphInput, {
                        recursionLimit: 12,
                        signal: graphSignal,
                    });
                }
                let response = contentText(result.messages.at(-1));
                if (pending.length === 1) {
                    const proposed = pending[0]!;
                    try {
                        const preview = await this.proposals.prepare(
                            userId,
                            proposed,
                        );
                        const token = randomUUID();
                        const expiresAt = new Date(
                            Date.now() + CONFIRMATION_TTL_MS,
                        );
                        const stored: StoredPendingAction = {
                            ...proposed,
                            token,
                            expiresAt: expiresAt.toISOString(),
                            preview,
                        };
                        response = renderPreview(preview, token);
                        const row = await this.memory.storeProposal(
                            userId,
                            context.id,
                            proposed,
                            stored.token,
                            expiresAt,
                            preview,
                            response,
                        );
                        await this.audit.record({
                            userId,
                            event: "proposed",
                            conversationId: context.id,
                            kind: proposed.kind,
                            action: proposed,
                        });
                        return {
                            conversationId: context.id,
                            message: publicMessage(row),
                        };
                    } catch (error) {
                        if (
                            !(error instanceof ApiError) &&
                            !(
                                error instanceof Error &&
                                error.name === "ZodError"
                            )
                        )
                            throw error;
                        logger.warn(
                            {
                                userId,
                                conversationId: context.id,
                                kind: proposed.kind,
                            },
                            "Pending action rejected at proposal time",
                        );
                        response =
                            "I couldn't prepare that change: the record wasn't found in your account or some details are invalid. No change was made.";
                    }
                } else if (pending.length > 1) {
                    response =
                        "I prepared multiple changes, but for safety please request and confirm one change at a time. No changes were made.";
                }
                const row = await this.memory.append(
                    context.id,
                    "ASSISTANT",
                    response,
                );
                return {
                    conversationId: context.id,
                    message: publicMessage(row),
                };
            } catch (error) {
                captureError(error, { operation: "ai.chat" });
                throw error;
            } finally {
                const elapsedMs =
                    Number(process.hrtime.bigint() - started) / 1e6;
                metrics.ai(elapsedMs);
                logger.info(
                    { userId, conversationId, elapsedMs },
                    "AI request completed",
                );
            }
        });
    }

    conversations(userId: string, page = 1, limit = 30) {
        return this.memory.list(userId, page, limit);
    }
    conversation(userId: string, conversationId: string) {
        return this.memory.conversation(userId, conversationId);
    }
    messages(userId: string, conversationId: string, page = 1, limit = 50) {
        return this.memory.messages(userId, conversationId, page, limit);
    }
    deleteConversation(userId: string, conversationId: string) {
        return this.memory.delete(userId, conversationId);
    }
}
export const aiService = new AiService();
