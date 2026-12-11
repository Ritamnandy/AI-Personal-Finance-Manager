import { describe, expect, test } from "bun:test";
import { toolProgressMessage } from "../../src/ai/graph/tool-progress.js";

describe("AI tool progress messages", () => {
    test("maps known tools to user-facing status text", () => {
        expect(toolProgressMessage("search_transactions")).toBe(
            "Searching your transactions...",
        );
        expect(toolProgressMessage("get_budget_progress")).toBe(
            "Checking your budget progress...",
        );
        expect(toolProgressMessage("create_expense")).toBe(
            "Preparing an expense transaction...",
        );
    });

    test("does not expose an unknown tool name", () => {
        expect(toolProgressMessage("private_internal_tool")).toBe(
            "Checking your financial data...",
        );
    });
});
