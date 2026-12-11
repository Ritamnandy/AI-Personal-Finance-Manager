import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { analyticsService } from "../../services/analytics/analytics.service.js";

const monthSchema = z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .describe(
        "Calendar month in YYYY-MM format (for example '2026-11'), in the user's timezone. " +
            "Resolve phrases like 'this month' or 'last month' from the current date before calling.",
    );

export const analyticsTools = (userId: string) => [
    tool(async ({ month: m }) => analyticsService.monthly(userId, m), {
        name: "get_monthly_summary",
        description:
            "Read-only. Get the overall totals for ONE calendar month: total income, total expenses and " +
            "net (income minus expenses). Use this for questions like 'how did I do in November?' or " +
            "'what's my net this month?'. Totals are computed by the backend, so quote them exactly and do not " +
            "recalculate. The headline totals are in the user's base currency, and any other currency is " +
            "returned as a separate total, which you must never add to the headline. If the month is still in " +
            "progress, treat the result as month to date. For a category breakdown, use the category tools " +
            "instead; for a change versus the previous month, use compare_monthly_expenses.",
        schema: z.object({ month: monthSchema }),
    }),
    tool(
        async ({ month: m, type }) =>
            analyticsService.categories(userId, m, type),
        {
            name: "get_expenses_by_category",
            description:
                "Read-only. Get totals grouped by category for ONE month, for either expenses or income " +
                "(selected with 'type'; the default is EXPENSE despite the tool's name). Use this for 'where did my " +
                "money go?' or 'how much did I spend on food?'. Each category total is in a stated currency; " +
                "keep currencies separate. Categories with no activity may be absent from the result. " +
                "For income-only breakdowns you can use get_income_by_category.",
            schema: z.object({
                month: monthSchema,
                type: z
                    .enum(["INCOME", "EXPENSE"])
                    .default("EXPENSE")
                    .describe(
                        "EXPENSE for spending (default); INCOME for earnings. Transfers are not included.",
                    ),
            }),
        },
    ),
    tool(
        async ({ month: m }) =>
            analyticsService.categories(userId, m, "INCOME"),
        {
            name: "get_income_by_category",
            description:
                "Read-only. Get income totals grouped by category (salary, freelance and so on) for ONE month. " +
                "Use this when the user asks specifically where their income came from. " +
                "Equivalent to get_expenses_by_category with type INCOME. Keep currencies separate.",
            schema: z.object({ month: monthSchema }),
        },
    ),
    tool(async ({ month: m }) => analyticsService.comparison(userId, m), {
        name: "compare_monthly_expenses",
        description:
            "Read-only. Compare total EXPENSES in the given month with the immediately preceding calendar " +
            "month: returns both totals and the backend-calculated difference and percentage change, per " +
            "currency. Use this for 'am I spending more than last month?'. It covers expenses only, so for " +
            "income or net use get_monthly_summary on each month. If the requested month is still in " +
            "progress, the comparison is month to date against a full month, so say so rather than " +
            "presenting it as a like-for-like change.",
        schema: z.object({ month: monthSchema }),
    }),
];
