import { describe, expect, mock, test } from "bun:test";
const createTransaction = mock(async (_userId: string, input: unknown) => ({ id: "tx-1", ...input as object }));
mock.module("../../src/services/transaction/transaction.service.js", () => ({ transactionService: { create: createTransaction } }));
mock.module("../../src/services/budget/budget.service.js", () => ({ budgetService: { create: mock(async () => ({})) } }));
const { AiService } = await import("../../src/ai/ai.service.js");

describe("AI confirmation gate", () => {
    test("executes only the action bound to a one-use server token", async () => {
        let used = false;
        const action = { kind: "create_transaction" as const, userId: "user-1", token: "12345678-1234-1234-1234-123456789abc", expiresAt: new Date(Date.now() + 60_000).toISOString(), args: { accountId: "00000000-0000-4000-8000-000000000001", categoryId: "00000000-0000-4000-8000-000000000002", type: "INCOME" as const, amount: "5.00", date: "2026-12-10" } };
        const memory = {
            begin: async () => ({ id: "conversation-1", history: [] }),
            append: mock(async (_conversationId: string, role: string, content: string, responseType: string | undefined, metadata: object | undefined) => ({ id: "message-1", role, content, responseType: responseType ?? null, metadata: metadata ?? {}, createdAt: new Date() })),
            claim: async (_userId: string, _conversationId: string, token: string) => { if (used || token !== action.token) return null; used = true; return action; },
        };
        const service = new AiService(memory as never, undefined, { record: async () => undefined } as never);
        const response = await service.chat("user-1", `CONFIRM ${action.token}`, "conversation-1");
        expect(response.message.content).toContain("Confirmed and completed");
        expect(createTransaction).toHaveBeenCalledTimes(1);
        const replay = await service.chat("user-1", `CONFIRM ${action.token}`, "conversation-1");
        expect(replay.message.content).toContain("invalid, expired, or already used");
        expect(createTransaction).toHaveBeenCalledTimes(1);
    });
});
