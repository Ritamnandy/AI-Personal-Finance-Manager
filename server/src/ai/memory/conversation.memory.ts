import { createHash } from "node:crypto";
import { z } from "zod";
import { prisma } from "../../config/prisma.config.js";
import { Prisma } from "../../../generated/prisma/client.js";
import { handlePrismaError } from "../../utils/prisma.error_handling.js";
import { ApiError } from "../../utils/apiError.js";
import type { PendingAction, ActionPreview } from "../actions.types.js";
import { transactionValidation } from "../../validators/transaction.validate.js";
import { budgetValidation } from "../../validators/budget.validate.js";

const actionSchema = z.discriminatedUnion("kind", [
    z
        .object({
            kind: z.literal("create_transaction"),
            userId: z.string().uuid(),
            args: transactionValidation.create,
        })
        .strict(),
    z
        .object({
            kind: z.literal("update_transaction"),
            userId: z.string().uuid(),
            transactionId: z.string().uuid(),
            input: transactionValidation.update,
        })
        .strict(),
    z
        .object({
            kind: z.literal("delete_transaction"),
            userId: z.string().uuid(),
            transactionId: z.string().uuid(),
        })
        .strict(),
    z
        .object({
            kind: z.literal("create_budget"),
            userId: z.string().uuid(),
            args: budgetValidation.create,
        })
        .strict(),
]);
const hashToken = (token: string) =>
    createHash("sha256").update(token).digest("hex");

export class ConversationMemory {
    async create(userId: string, title: string) {
        try {
            return await prisma.aiConversation.create({
                data: { userId, title: title.slice(0, 100) },
                select: { id: true },
            });
        } catch (error) {
            handlePrismaError(error, "ai.conversation.create");
        }
    }
    async ownedConversation(userId: string, conversationId: string) {
        try {
            return await prisma.aiConversation.findFirst({
                where: { id: conversationId, userId },
                select: { id: true },
            });
        } catch (error) {
            handlePrismaError(error, "ai.conversation.find");
        }
    }
    async conversation(userId: string, conversationId: string) {
        try {
            return await prisma.aiConversation.findFirst({
                where: { id: conversationId, userId },
                select: {
                    id: true,
                    title: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
        } catch (error) {
            handlePrismaError(error, "ai.conversation.find");
        }
    }
    async recent(userId: string, conversationId: string, limit = 10) {
        try {
            const owner = await this.ownedConversation(userId, conversationId);
            if (!owner) return null;
            const rows = await prisma.aiMessage.findMany({
                where: { conversationId },
                orderBy: { createdAt: "desc" },
                take: Math.min(limit, 10),
                select: {
                    id: true,
                    role: true,
                    content: true,
                    responseType: true,
                    metadata: true,
                    createdAt: true,
                },
            });
            return rows.reverse();
        } catch (error) {
            handlePrismaError(error, "ai.conversation.recent");
        }
    }
    async append(
        conversationId: string,
        role: "USER" | "ASSISTANT",
        content: string,
        responseType?: string,
        metadata?: Record<string, unknown>,
    ) {
        try {
            return await prisma.aiMessage.create({
                data: {
                    conversationId,
                    role,
                    content: content.slice(0, 4000),
                    ...(responseType ? { responseType } : {}),
                    ...(metadata
                        ? { metadata: metadata as Prisma.InputJsonValue }
                        : {}),
                },
                select: {
                    id: true,
                    role: true,
                    content: true,
                    responseType: true,
                    metadata: true,
                    createdAt: true,
                },
            });
        } catch (error) {
            handlePrismaError(error, "ai.message.append");
        }
    }
    async storeProposal(
        userId: string,
        conversationId: string,
        action: PendingAction,
        token: string,
        expiresAt: Date,
        preview: ActionPreview,
        content: string,
    ) {
        try {
            return await prisma.$transaction(
                async (tx) => {
                    const owner = await tx.aiConversation.findFirst({
                        where: { id: conversationId, userId },
                        select: { id: true },
                    });
                    if (!owner)
                        throw ApiError.notFound("Conversation not found");
                    await tx.aiPendingAction.create({
                        data: {
                            userId,
                            conversationId,
                            actionType: action.kind,
                            action: action as unknown as Prisma.InputJsonValue,
                            preview: JSON.parse(
                                JSON.stringify(preview),
                            ) as Prisma.InputJsonValue,
                            tokenHash: hashToken(token),
                            expiresAt,
                        },
                    });
                    return tx.aiMessage.create({
                        data: {
                            conversationId,
                            role: "ASSISTANT",
                            content: content.slice(0, 4000),
                            responseType: "TRANSACTION_CONFIRMATION",
                            metadata: {
                                preview: JSON.parse(JSON.stringify(preview)),
                            } as Prisma.InputJsonValue,
                        },
                        select: {
                            id: true,
                            role: true,
                            content: true,
                            responseType: true,
                            metadata: true,
                            createdAt: true,
                        },
                    });
                },
                {
                    isolationLevel:
                        Prisma.TransactionIsolationLevel.Serializable,
                },
            );
        } catch (error) {
            handlePrismaError(error, "ai.proposal.store");
        }
    }
    async claimPending(
        userId: string,
        conversationId: string,
        token: string,
    ): Promise<PendingAction | null> {
        try {
            return await prisma.$transaction(
                async (tx) => {
                    const now = new Date();
                    const record = await tx.aiPendingAction.findFirst({
                        where: { userId, conversationId },
                        orderBy: { createdAt: "desc" },
                        select: {
                            id: true,
                            action: true,
                            tokenHash: true,
                            consumedAt: true,
                            expiresAt: true,
                        },
                    });
                    if (
                        !record ||
                        record.tokenHash !== hashToken(token) ||
                        record.consumedAt ||
                        record.expiresAt <= now
                    )
                        return null;
                    const action = actionSchema.safeParse(record.action);
                    if (!action.success || action.data.userId !== userId)
                        return null;
                    const consumed = await tx.aiPendingAction.updateMany({
                        where: {
                            id: record.id,
                            userId,
                            tokenHash: hashToken(token),
                            consumedAt: null,
                            expiresAt: { gt: now },
                        },
                        data: { consumedAt: now },
                    });
                    return consumed.count === 1 ? action.data : null;
                },
                {
                    isolationLevel:
                        Prisma.TransactionIsolationLevel.Serializable,
                },
            );
        } catch (error) {
            handlePrismaError(error, "ai.confirmation.claim");
        }
    }
    async listConversations(userId: string, page = 1, limit = 30) {
        try {
            const [conversations, total] = await Promise.all([
                prisma.aiConversation.findMany({
                    where: { userId },
                    orderBy: { updatedAt: "desc" },
                    skip: (page - 1) * limit,
                    take: limit,
                    select: {
                        id: true,
                        title: true,
                        createdAt: true,
                        updatedAt: true,
                        messages: {
                            orderBy: { createdAt: "desc" },
                            take: 1,
                            select: { content: true },
                        },
                    },
                }),
                prisma.aiConversation.count({ where: { userId } }),
            ]);
            return {
                conversations: conversations.map(
                    ({ messages, ...conversation }) => ({
                        ...conversation,
                        lastMessage: messages[0]?.content ?? null,
                    }),
                ),
                page,
                limit,
                total,
                hasMore: page * limit < total,
            };
        } catch (error) {
            handlePrismaError(error, "ai.conversation.list");
        }
    }
    async listMessages(
        userId: string,
        conversationId: string,
        page = 1,
        limit = 50,
    ) {
        try {
            if (!(await this.ownedConversation(userId, conversationId)))
                return null;
            const [messages, total] = await Promise.all([
                prisma.aiMessage.findMany({
                    where: { conversationId },
                    orderBy: { createdAt: "desc" },
                    skip: (page - 1) * limit,
                    take: limit,
                    select: {
                        id: true,
                        role: true,
                        content: true,
                        responseType: true,
                        metadata: true,
                        createdAt: true,
                    },
                }),
                prisma.aiMessage.count({ where: { conversationId } }),
            ]);
            return {
                messages: messages.reverse(),
                page,
                limit,
                total,
                hasMore: page * limit < total,
            };
        } catch (error) {
            handlePrismaError(error, "ai.message.list");
        }
    }
    async deleteConversation(userId: string, conversationId: string) {
        try {
            const result = await prisma.aiConversation.deleteMany({
                where: { id: conversationId, userId },
            });
            return result.count > 0;
        } catch (error) {
            handlePrismaError(error, "ai.conversation.delete");
        }
    }
    async baseCurrency(userId: string) {
        try {
            return (
                (
                    await prisma.user.findUnique({
                        where: { id: userId },
                        select: { currency: true },
                    })
                )?.currency ?? "INR"
            );
        } catch (error) {
            handlePrismaError(error, "ai.user.currency");
        }
    }
}
