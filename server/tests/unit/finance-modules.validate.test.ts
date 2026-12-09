import { describe, expect, test } from "bun:test";
import { categoryValidation } from "../../src/validators/category.validate.js";
import { budgetValidation } from "../../src/validators/budget.validate.js";
import { reportValidation } from "../../src/validators/report.validate.js";

describe("category and budget request validation", () => {
    test("rejects client supplied ownership and accepts a valid category", () => {
        expect(categoryValidation.create.safeParse({ name: "Food", type: "EXPENSE", userId: "someone-else" }).success).toBe(false);
        expect(categoryValidation.create.safeParse({ name: " Food ", type: "EXPENSE" }).success).toBe(true);
    });

    test("validates positive decimal budget amounts and alert ranges", () => {
        const base = { categoryId: null, amount: "5000.25", period: "MONTHLY", startDate: "2026-02-01", endDate: "2026-02-28", alertThreshold: 80 };
        expect(budgetValidation.create.safeParse(base).success).toBe(true);
        expect(budgetValidation.create.safeParse({ ...base, amount: "0" }).success).toBe(false);
        expect(budgetValidation.create.safeParse({ ...base, alertThreshold: 101 }).success).toBe(false);
        expect(budgetValidation.create.safeParse({ ...base, startDate: "2026-02-29" }).success).toBe(false);
    });

    test("rejects invalid report ranges", () => {
        expect(reportValidation.range.safeParse({ from: "2026-01-01", to: "2025-12-31" }).success).toBe(false);
    });
});
