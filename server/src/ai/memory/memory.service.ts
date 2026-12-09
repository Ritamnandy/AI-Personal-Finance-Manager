import { ApiError } from "../../utils/apiError.js";
import { ConversationMemory } from "./conversation.memory.js";
export class MemoryService {
    constructor(private readonly memory = new ConversationMemory()) {}
    async begin(userId: string, message: string, conversationId?: string) {
        const id = conversationId ?? (await this.memory.create(userId, message)).id;
        if (conversationId && !await this.memory.ownedConversation(userId, conversationId)) throw ApiError.notFound("Conversation not found");
        const history = await this.memory.recent(userId, id);
        if (!history) throw ApiError.notFound("Conversation not found");
        return { id, history };
    }
    append(conversationId: string, role: "USER" | "ASSISTANT", content: string, responseType?: string, metadata?: import("../actions.types.js").StoredPendingAction) {
        return this.memory.append(conversationId, role, content, responseType, metadata);
    }
    pending(userId: string, conversationId: string) { return this.memory.latestPending(userId, conversationId); }
    consume(messageId: string) { return this.memory.consumePending(messageId); }
    claim(userId: string, conversationId: string, token: string) { return this.memory.claimPending(userId, conversationId, token); }
}
