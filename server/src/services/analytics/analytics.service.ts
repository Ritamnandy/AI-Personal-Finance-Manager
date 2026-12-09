import { Prisma } from "../../../generated/prisma/client.js";
import { analyticsRepository } from "../../repositories/analytics.repository.js";
import { budgetService } from "../budget/budget.service.js";
import type { DateRangeInput } from "../../validators/analytics.validate.js";
const monthString = (date: Date) => `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
const shiftMonth = (month: string, delta: number) => { const [y, m] = month.split("-").map(Number); return monthString(new Date(Date.UTC(y!, m! - 1 + delta, 1))); };
export class AnalyticsService {
    constructor(private readonly repository = analyticsRepository) {}
    async overview(userId: string, month = monthString(new Date())) {
        const [totals, categories, budgets] = await Promise.all([
            this.repository.overview(userId, month),
            this.categories(userId, month, "EXPENSE"),
            budgetService.summary(userId, month),
        ]);
        return { ...totals, expenseByCategory: categories, budgetUtilization: budgets };
    }
    monthly(userId: string, month = monthString(new Date())) { return this.repository.overview(userId, month); }
    async categories(userId: string, month: string, type: "INCOME" | "EXPENSE") {
        const { from, to } = this.repository.monthBounds(month);
        return this.repository.byCategory(userId, type, from, to);
    }
    async categoriesInRange(userId: string, range: DateRangeInput, type: "INCOME" | "EXPENSE") {
        return this.repository.byCategory(userId, type, new Date(`${range.from}T00:00:00.000Z`), new Date(`${range.to}T00:00:00.000Z`));
    }
    async trends(userId: string, range: DateRangeInput) {
        const rows = await this.repository.dailyTrend(userId, new Date(`${range.from}T00:00:00.000Z`), new Date(`${range.to}T00:00:00.000Z`));
        return rows.map((row) => ({ date: row.transactionDate, type: row.type, currency: row.currency, total: row._sum.amount ?? new Prisma.Decimal(0) }));
    }
    async comparison(userId: string, month = monthString(new Date())) {
        const currentBounds = this.repository.monthBounds(month);
        const previousMonth = shiftMonth(month, -1);
        const previousBounds = this.repository.monthBounds(previousMonth);
        const [current, previous] = await Promise.all([
            this.repository.rangeTotals(userId, currentBounds.from, currentBounds.to),
            this.repository.rangeTotals(userId, previousBounds.from, previousBounds.to),
        ]);
        const currencies = new Set([...Object.keys(current), ...Object.keys(previous)]);
        const changes = Object.fromEntries([...currencies].map((currency) => {
            const currentExpense = current[currency]?.expense ?? new Prisma.Decimal(0);
            const previousExpense = previous[currency]?.expense ?? new Prisma.Decimal(0);
            const change = currentExpense.minus(previousExpense);
            return [currency, { currentExpense, previousExpense, change, changePercent: previousExpense.isZero() ? null : change.dividedBy(previousExpense).times(100).toDecimalPlaces(2) }];
        }));
        return { currentMonth: month, previousMonth, current, previous, expenseChangesByCurrency: changes };
    }
    async monthlyTrend(userId: string, month: string) {
        return Promise.all(Array.from({ length: 6 }, async (_, index) => {
            const itemMonth = shiftMonth(month, index - 5);
            const { from, to } = this.repository.monthBounds(itemMonth);
            const totals = await this.repository.rangeTotals(userId, from, to);
            const currencyTotals = Object.fromEntries(Object.entries(totals).map(([currency, value]) => [currency, { ...value, savings: value.income.minus(value.expense) }]));
            return { month: itemMonth, currencyTotals };
        }));
    }
    async daily(userId: string, month: string) {
        const { from, to } = this.repository.monthBounds(month);
        return this.trends(userId, { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) });
    }
}
export const analyticsService = new AnalyticsService();
