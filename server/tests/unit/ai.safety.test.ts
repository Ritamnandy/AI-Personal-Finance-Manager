import { describe, expect, test } from "bun:test";
import { AiService } from "../../src/ai/ai.service.js";

describe("AI assistant safety gates", () => {
    test("rejects credentials before memory persistence or model invocation", async () => {
        const memory = { begin: async () => { throw new Error("memory should not run"); } };
        const service = new AiService(memory as never);
        await expect(service.chat("user-1", "my password: secret-value")).rejects.toMatchObject({ statusCode: 400 });
    });
});
