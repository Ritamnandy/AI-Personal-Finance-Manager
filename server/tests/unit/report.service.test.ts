import { describe, expect, mock, test } from "bun:test";
import { Prisma } from "../../generated/prisma/client.js";
mock.module("../../src/services/analytics/analytics.service.js", () => ({ analyticsService: {
    monthly: async () => ({ baseCurrency: "INR", totalIncome: new Prisma.Decimal("1000"), totalExpense: new Prisma.Decimal("300"), savings: new Prisma.Decimal("700"), currencyTotals: { INR: { income: new Prisma.Decimal("1000"), expense: new Prisma.Decimal("300") }, USD: { income: new Prisma.Decimal("10"), expense: new Prisma.Decimal("2") } } }),
    categories: async (_userId: string, _month: string, type: string) => [{ categoryId: "c1", categoryName: type, currency: "INR", total: new Prisma.Decimal("300"), count: 1 }],
} }));
mock.module("../../src/services/budget/budget.service.js", () => ({ budgetService: { summary: async () => [] } }));
const { ReportService } = await import("../../src/services/report/report.service.js");

describe("ReportService monthly report", () => {
    test("persists base currency scalars and keeps other currencies separated", async () => {
        const saveMonthly = mock(async (_userId: string, _month: Date, data: unknown) => ({ id: "report-1", ...data as object }));
        const service = new ReportService({ saveMonthly } as never);
        const report = await service.monthly("user-1", "2026-12");
        expect(saveMonthly).toHaveBeenCalledTimes(1);
        expect(report.report.totalIncome).toBe("1000");
        expect(report.report.currencyTotals.USD).toEqual({ income: "10", expense: "2", savings: "8" });
    });
});
