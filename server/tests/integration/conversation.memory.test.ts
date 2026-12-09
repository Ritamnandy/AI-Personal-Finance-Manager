import { describe, expect, mock, test } from "bun:test";
const findConversation = mock(async ({ where }: { where: { id: string; userId: string } }) => where.userId === "owner" ? { id: where.id } : null);
const findMany = mock(async () => [{ id: "m1", role: "USER", content: "hello", responseType: null, metadata: null }]);
mock.module("../../src/config/prisma.config.js", () => ({ prisma: { aiConversation: { findFirst: findConversation }, aiMessage: { findMany } } }));
const { ConversationMemory } = await import("../../src/ai/memory/conversation.memory.js");

describe("conversation memory ownership", () => {
    test("retrieves recent messages only after ownership is established", async () => {
        const memory = new ConversationMemory();
        expect(await memory.recent("intruder", "conversation-1")).toBeNull();
        expect(findMany).not.toHaveBeenCalled();
        const result = await memory.recent("owner", "conversation-1", 100);
        expect(result).toHaveLength(1);
        expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { conversationId: "conversation-1" }, take: 10 }));
    });
});
