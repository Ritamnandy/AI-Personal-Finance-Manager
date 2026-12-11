import { ApiError } from "../../utils/apiError.js";
import type { PendingAction, ActionPreview } from "../actions.types.js";
import { ConversationMemory } from "./conversation.memory.js";
export class MemoryService {
    constructor(private readonly memory = new ConversationMemory()) {}
    async begin(userId: string, message: string, conversationId?: string) {
        const id =
            conversationId ?? (await this.memory.create(userId, message)).id;
        if (
            conversationId &&
            !(await this.memory.ownedConversation(userId, conversationId))
        )
            throw ApiError.notFound("Conversation not found");
        const history = await this.memory.recent(userId, id);
        if (!history) throw ApiError.notFound("Conversation not found");
        return { id, history };
    }
    append(
        conversationId: string,
        role: "USER" | "ASSISTANT",
        content: string,
        responseType?: string,
        metadata?: Record<string, unknown>,
    ) {
        return this.memory.append(
            conversationId,
            role,
            content,
            responseType,
            metadata,
        );
    }
    storeProposal(
        userId: string,
        conversationId: string,
        action: PendingAction,
        token: string,
        expiresAt: Date,
        preview: ActionPreview,
        content: string,
    ) {
        return this.memory.storeProposal(
            userId,
            conversationId,
            action,
            token,
            expiresAt,
            preview,
            content,
        );
    }
    claim(userId: string, conversationId: string, token: string) {
        return this.memory.claimPending(userId, conversationId, token);
    }
    list(userId: string, page?: number, limit?: number) {
        return this.memory.listConversations(userId, page, limit);
    }
    conversation(userId: string, conversationId: string) {
        return this.memory.conversation(userId, conversationId);
    }
    messages(
        userId: string,
        conversationId: string,
        page?: number,
        limit?: number,
    ) {
        return this.memory.listMessages(userId, conversationId, page, limit);
    }
    delete(userId: string, conversationId: string) {
        return this.memory.deleteConversation(userId, conversationId);
    }
    baseCurrency(userId: string) {
        return this.memory.baseCurrency(userId);
    }
}
