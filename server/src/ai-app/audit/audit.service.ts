import { createHash } from "node:crypto";
import { prisma } from "../../config/prisma.config.js";
import { logger } from "../../observability/logger.js";
import { currentTrace } from "../../observability/tracing.js";

export type AuditEvent =
    | "proposed"
    | "confirmed"
    | "executed"
    | "failed"
    | "rejected_confirmation"
    | "blocked_input"
    | "verify_failed";

export type AuditEntry = {
    userId: string;
    event: AuditEvent;
    conversationId?: string | undefined;
    kind?: string | undefined;
    action?: unknown;
};

export const hashAction = ( action: unknown ): string =>
    createHash( "sha256" ).update( JSON.stringify( action ) ).digest( "hex" );

/** Never stores message text or amounts: only who, what kind, when, and a hash. */
export class AuditService
{
    async record ( entry: AuditEntry ): Promise<void>
    {
        try
        {
            await prisma.aiAuditLog.create( {
                data: {
                    userId: entry.userId,
                    event: entry.event,
                    conversationId: entry.conversationId ?? null,
                    kind: entry.kind ?? null,
                    actionHash: entry.action === undefined ? null : hashAction( entry.action ),
                    traceId: currentTrace()?.traceId ?? null,
                },
            } );
        } catch ( error )
        {
            // Best effort by design: an audit outage must not take chat down. It IS logged loudly.
            logger.error( { event: entry.event, userId: entry.userId, error: String( error ) }, "AI audit write failed" );
        }
    }
}
export const auditService = new AuditService();
