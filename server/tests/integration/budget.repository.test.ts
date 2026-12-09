import { beforeEach, describe, expect, mock, test } from "bun:test";
import { Prisma } from "../../generated/prisma/client.js";

const budget = { id: "budget-1", userId: "user-1", categoryId: "category-1", amount: new Prisma.Decimal("500.00"), period: "MONTHLY", alertThreshold: 80, startDate: new Date("2026-12-01T00:00:00Z"), endDate: new Date("2026-12-31T00:00:00Z") };
let aggregateWhere: unknown;
const prismaStub = {
    budget: { findFirst: mock(async () => budget), findMany: mock(async () => [budget]) },
    user: { findUnique: mock(async () => ({ currency: "INR" })) },
    category: { findFirst: mock(async () => ({ id: "category-1" })) },
    transaction: { aggregate: mock(async ({ where }: { where: unknown }) => { aggregateWhere = where; return { _sum: { amount: new Prisma.Decimal("125.25") } }; }) },
};
mock.module("../../src/config/prisma.config.js", () => ({ prisma: prismaStub }));
const { BudgetRepository } = await import("../../src/repositories/budget.repository.js");

describe("BudgetRepository progress calculation", () => {
    beforeEach(() => { aggregateWhere = undefined; });
    test("calculates remaining, percentage and threshold with Decimal values", async () => {
        const result = await new BudgetRepository().progress("user-1", "budget-1");
        expect(result?.spent.toString()).toBe("125.25");
        expect(result?.remaining.toString()).toBe("374.75");
        expect(result?.percentUsed.toString()).toBe("25.05");
        expect(result?.alertTriggered).toBe(false);
        expect(result?.currency).toBe("INR");
    });
    test("limits spend to the budget dates, active expenses, and base currency", async () => {
        await new BudgetRepository().progress("user-1", "budget-1");
        expect(aggregateWhere).toMatchObject({
            userId: "user-1", type: "EXPENSE", deletedAt: null,
            transactionDate: { gte: budget.startDate, lte: budget.endDate },
            OR: [{ accountId: null }, { account: { is: { currency: "INR" } } }],
            categoryId: "category-1",
        });
    });
});
