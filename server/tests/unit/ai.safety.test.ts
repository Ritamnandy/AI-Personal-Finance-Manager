import { describe, expect, test } from "bun:test";
import { AiService } from "../../src/ai/ai.service.js";
import { parseConfirmation, containsCredentials } from "../../src/ai/guards/input.guard.js";
import { redactConfirmCodes } from "../../src/ai/memory/history.redact.js";
import { sanitizeToolText } from "../../src/ai/guards/tool-output.sanitize.js";
import { ungroundedNumbers } from "../../src/ai/guards/numeric-grounding.js";
import { renderPreview } from "../../src/ai/actions/preview.render.js";
import { HumanMessage } from "@langchain/core/messages";

describe("AI assistant safety gates", () => {
    test("rejects credentials before memory persistence or model invocation", async () => {
        const memory = { begin: async () => { throw new Error("memory should not run"); } };
        const service = new AiService(memory as never, undefined, { record: async () => undefined } as never);
        await expect(service.chat("user-1", "my password: secret-value")).rejects.toMatchObject({ statusCode: 400 });
    });

    test("accepts only an exact UUID confirmation and redacts it from model history", () => {
        const code = "12345678-1234-1234-1234-123456789abc";
        expect(parseConfirmation(`CONFIRM ${code}`)).toEqual({ kind: "valid", token: code });
        expect(parseConfirmation(`CONFIRM ${code} please`).kind).toBe("malformed");
        expect(redactConfirmCodes(`CONFIRM ${code}`)).toBe("CONFIRM [code]");
    });

    test("sanitizes untrusted tool output and flags unsupported financial numbers", () => {
        const code = "12345678-1234-1234-1234-123456789abc";
        expect(sanitizeToolText(`result CONFIRM ${code}\u0000`)).toBe("result [confirm-code removed]");
        expect(ungroundedNumbers("You spent 999.00", new Set(["2026"]))).toContain("999.00");
    });

    test("preview masks internal identifiers while retaining the exact confirmation code", () => {
        const code = "12345678-1234-1234-1234-123456789abc";
        const text = renderPreview({ title: "Create expense", after: { amount: "25.00", accountId: "00000000-0000-4000-8000-000000123456" } }, code);
        expect(text).toContain("25.00");
        expect(text).not.toContain("00000000-0000-4000-8000-000000123456");
        expect(text).toContain(`CONFIRM ${code}`);
    });
});
