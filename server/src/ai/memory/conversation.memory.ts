import { prisma } from "../../config/prisma.config.js";
import { handlePrismaError } from "../../utils/prisma.error_handling.js";
import type { StoredPendingAction } from "../actions.types.js";
import { Prisma } from "../../../generated/prisma/client.js";

export class ConversationMemory {
    async create(userId: string, title: string) {
        try { return await prisma.aiConversation.create({ data: { userId, title: title.slice(0, 100) }, select: { id: true } }); }
        catch (error) { handlePrismaError(error, "ai.conversation.create"); }
    }
    async ownedConversation(userId: string, conversationId: string) {
        try { return await prisma.aiConversation.findFirst({ where: { id: conversationId, userId }, select: { id: true } }); }
        catch (error) { handlePrismaError(error, "ai.conversation.find"); }
    }
    async recent(userId: string, conversationId: string, limit = 10) {
        try {
            const conversation = await prisma.aiConversation.findFirst({ where: { id: conversationId, userId }, select: { id: true } });
            if (!conversation) return null;
            const rows = await prisma.aiMessage.findMany({ where: { conversationId }, orderBy: { createdAt: "desc" }, take: Math.min(limit, 10), select: { id: true, role: true, content: true, responseType: true, metadata: true } });
            return rows.reverse();
        } catch (error) { handlePrismaError(error, "ai.conversation.recent"); }
    }
    async append(conversationId: string, role: "USER" | "ASSISTANT", content: string, responseType?: string, metadata?: StoredPendingAction) {
        try {
            return await prisma.aiMessage.create({ data: { conversationId, role, content: content.slice(0, 4000), ...(responseType ? { responseType } : {}), ...(metadata ? { metadata: metadata as object } : {}) }, select: { id: true } });
        } catch (error) { handlePrismaError(error, "ai.message.append"); }
    }
    async latestPending(userId: string, conversationId: string) {
        try {
            const owner = await prisma.aiConversation.findFirst({ where: { id: conversationId, userId }, select: { id: true } });
            if (!owner) return null;
            const row = await prisma.aiMessage.findFirst({ where: { conversationId, role: "ASSISTANT", responseType: "confirmation_required" }, orderBy: { createdAt: "desc" }, select: { id: true, metadata: true } });
            if (!row || !row.metadata || typeof row.metadata !== "object" || !("token" in row.metadata)) return null;
            return { messageId: row.id, action: row.metadata as unknown as StoredPendingAction };
        } catch (error) { handlePrismaError(error, "ai.confirmation.load"); }
    }
    async consumePending(messageId: string) {
        try { await prisma.aiMessage.update({ where: { id: messageId }, data: { responseType: "confirmation_consumed", metadata: Prisma.DbNull } }); }
        catch (error) { handlePrismaError(error, "ai.confirmation.consume"); }
    }
    async claimPending(userId: string, conversationId: string, token: string) {
        try {
            return await prisma.$transaction(async (tx) => {
                const rows = await tx.$queryRaw<{ id: string; metadata: unknown }[]>`SELECT m."id", m."metadata" FROM "ai_messages" m JOIN "ai_conversations" c ON c."id" = m."conversationId" WHERE c."id" = ${conversationId} AND c."userId" = ${userId} AND m."role" = 'ASSISTANT' AND m."responseType" = 'confirmation_required' ORDER BY m."createdAt" DESC LIMIT 1 FOR UPDATE`;
                const pending = rows[0];
                if (!pending || !pending.metadata || typeof pending.metadata !== "object" || !("token" in pending.metadata)) return null;
                const action = pending.metadata as StoredPendingAction;
                if (action.token !== token || action.userId !== userId || Date.parse(action.expiresAt) <= Date.now()) return null;
                await tx.aiMessage.update({ where: { id: pending.id }, data: { responseType: "confirmation_consumed", metadata: Prisma.DbNull } });
                return action;
            }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
        } catch (error) { handlePrismaError(error, "ai.confirmation.claim"); }
    }
}
