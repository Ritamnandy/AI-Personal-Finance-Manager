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
    conversationId?: string;
    kind?: string;
    action?: unknown;
};
const hashAction = (action: unknown) =>
    createHash("sha256").update(JSON.stringify(action)).digest("hex");
export class AuditService {
    async record(entry: AuditEntry) {
        try {
            await prisma.aiAuditLog.create({
                data: {
                    userId: entry.userId,
                    conversationId: entry.conversationId ?? null,
                    event: entry.event,
                    kind: entry.kind ?? null,
                    actionHash:
                        entry.action === undefined
                            ? null
                            : hashAction(entry.action),
                    traceId: currentTrace()?.traceId ?? null,
                },
            });
        } catch (error) {
            logger.error(
                {
                    event: entry.event,
                    userId: entry.userId,
                    errorName:
                        error instanceof Error ? error.name : "UnknownError",
                },
                "AI audit write failed",
            );
        }
    }
}
export const auditService = new AuditService();
