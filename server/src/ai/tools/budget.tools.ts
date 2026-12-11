import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { budgetService } from "../../services/budget/budget.service.js";
import type { PendingAction } from "../actions.types.js";
import type { BudgetCreate } from "../../validators/budget.validate.js";
const id = z.string().uuid();
export const budgetTools = (userId: string, pending: PendingAction[]) => [
    tool(async ({ month }) => budgetService.list(userId, month), {
        name: "get_budgets",
        description: "List the user's budgets, optionally active in a month.",
        schema: z.object({
            month: z
                .string()
                .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
                .optional(),
        }),
    }),
    tool(async ({ budgetId }) => budgetService.progress(userId, budgetId), {
        name: "get_budget_progress",
        description: "Get actual spending and remaining amount for a budget.",
        schema: z.object({ budgetId: id }),
    }),
    tool(
        async ({
            categoryId,
            amount,
            period,
            startDate,
            endDate,
            alertThreshold,
        }) => {
            const args: BudgetCreate = {
                ...(categoryId !== undefined ? { categoryId } : {}),
                amount,
                period,
                startDate,
                endDate,
                alertThreshold,
            };
            pending.push({ kind: "create_budget", userId, args });
            return {
                confirmationRequired: true,
                operation: "create budget",
                amount,
                startDate,
                endDate,
            };
        },
        {
            name: "create_budget",
            description:
                "Propose a budget. Requires exact confirmation before it is saved.",
            schema: z.object({
                categoryId: id.nullable().optional(),
                amount: z.string().regex(/^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/),
                period: z
                    .enum(["WEEKLY", "MONTHLY", "YEARLY"])
                    .default("MONTHLY"),
                startDate: z.string().date(),
                endDate: z.string().date(),
                alertThreshold: z.number().int().min(1).max(100).default(80),
            }),
        },
    ),
];
