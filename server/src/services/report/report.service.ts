import { Prisma } from "../../../generated/prisma/client.js";
import { analyticsService } from "../analytics/analytics.service.js";
import { budgetService } from "../budget/budget.service.js";
import { reportRepository } from "../../repositories/report.repository.js";
import type { DateRangeInput } from "../../validators/analytics.validate.js";
const defaultMonth = () => new Date().toISOString().slice(0, 7);
export class ReportService {
    constructor(private readonly repository = reportRepository) {}
    async monthly(userId: string, month = defaultMonth()) {
        const [summary, expenseCategories, incomeCategories, budgets] = await Promise.all([
            analyticsService.monthly(userId, month), analyticsService.categories(userId, month, "EXPENSE"),
            analyticsService.categories(userId, month, "INCOME"), budgetService.summary(userId, month),
        ]);
        const [year, monthNumber] = month.split("-").map(Number);
        const report = {
            totalIncome: summary.totalIncome.toString(), totalExpense: summary.totalExpense.toString(), savings: summary.savings.toString(),
            baseCurrency: summary.baseCurrency,
            currencyTotals: Object.fromEntries(Object.entries(summary.currencyTotals).map(([currency, value]) => [currency, { income: value.income.toString(), expense: value.expense.toString(), savings: value.income.minus(value.expense).toString() }])),
            expenseCategories: expenseCategories.map((row) => ({ categoryId: row.categoryId, name: row.categoryName, total: row.total.toString() })),
            incomeCategories: incomeCategories.map((row) => ({ categoryId: row.categoryId, name: row.categoryName, total: row.total.toString() })),
            budgets: budgets.map((row) => ({ id: row.id, categoryId: row.categoryId, amount: row.amount.toString(), spent: row.spent.toString(), remaining: row.remaining.toString(), percentUsed: row.percentUsed.toString() })),
        };
        const saved = await this.repository.saveMonthly(userId, new Date(Date.UTC(year!, monthNumber! - 1, 1)), {
            totalIncome: report.totalIncome, totalExpense: report.totalExpense, totalSavings: report.savings,
            summary: report as unknown as Prisma.InputJsonValue,
        });
        return { ...saved, report };
    }
    async custom(userId: string, range: DateRangeInput) {
        const [income, expenses, trends] = await Promise.all([
            analyticsService.categoriesInRange(userId, range, "INCOME"),
            analyticsService.categoriesInRange(userId, range, "EXPENSE"),
            analyticsService.trends(userId, range),
        ]);
        // Category summaries are month-scoped; custom-range totals use only in-range trend records.
        const totals: Record<string, { income: Prisma.Decimal; expense: Prisma.Decimal }> = {};
        for (const item of trends) {
            const bucket = totals[item.currency] ??= { income: new Prisma.Decimal(0), expense: new Prisma.Decimal(0) };
            if (item.type === "INCOME") bucket.income = bucket.income.plus(item.total);
            else bucket.expense = bucket.expense.plus(item.total);
        }
        const currencyTotals = Object.fromEntries(Object.entries(totals).map(([currency, value]) => [currency, { ...value, savings: value.income.minus(value.expense) }]));
        return { from: range.from, to: range.to, currencyTotals, expenseCategories: expenses, incomeCategories: income };
    }
    categories(userId: string, month = defaultMonth()) { return Promise.all([analyticsService.categories(userId, month, "EXPENSE"), analyticsService.categories(userId, month, "INCOME")]).then(([expenses, income]) => ({ month, expenses, income })); }
    budgets(userId: string, month = defaultMonth()) { return budgetService.summary(userId, month); }
}
export const reportService = new ReportService();
