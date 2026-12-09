import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { analyticsService } from "../../services/analytics/analytics.service.js";
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional();
export const analyticsTools = (userId: string) => [
    tool(async ({ month: m }) => analyticsService.monthly(userId, m), { name: "get_monthly_summary", description: "Get deterministic totals for a calendar month.", schema: z.object({ month }) }),
    tool(async ({ month: m, type }) => analyticsService.categories(userId, m ?? new Date().toISOString().slice(0, 7), type), { name: "get_expenses_by_category", description: "Get category totals for income or expense in a month.", schema: z.object({ month, type: z.enum(["INCOME", "EXPENSE"]).default("EXPENSE") }) }),
    tool(async ({ month: m }) => analyticsService.categories(userId, m ?? new Date().toISOString().slice(0, 7), "INCOME"), { name: "get_income_by_category", description: "Get income totals by category in a month.", schema: z.object({ month }) }),
    tool(async ({ month: m }) => analyticsService.comparison(userId, m), { name: "compare_monthly_expenses", description: "Compare expenses in the requested month with the prior month.", schema: z.object({ month }) }),
];
