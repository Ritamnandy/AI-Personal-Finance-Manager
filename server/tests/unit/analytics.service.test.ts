import { describe, expect, test } from "bun:test";
import { Prisma } from "../../generated/prisma/client.js";
import { AnalyticsService } from "../../src/services/analytics/analytics.service.js";

describe("AnalyticsService currency-safe comparisons", () => {
    test("compares each currency separately without floating point math", async () => {
        const repository = {
            monthBounds: (month: string) => ({ from: new Date(`${month}-01T00:00:00Z`), to: new Date(`${month}-28T00:00:00Z`) }),
            rangeTotals: async (_userId: string, from: Date) => from.getUTCMonth() === 0
                ? { INR: { income: new Prisma.Decimal("100.10"), expense: new Prisma.Decimal("25.10") } }
                : { INR: { income: new Prisma.Decimal("120.00"), expense: new Prisma.Decimal("20.00") }, USD: { income: new Prisma.Decimal("10"), expense: new Prisma.Decimal("4") } },
        };
        const service = new AnalyticsService(repository as never);
        const result = await service.comparison("user-1", "2026-02");
        expect(result.expenseChangesByCurrency.INR?.change.toString()).toBe("-5.1");
        expect(result.expenseChangesByCurrency.USD?.change.toString()).toBe("4");
    });
});
