import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { transactionService } from "../../services/transaction/transaction.service.js";
import type { PendingAction } from "../actions.types.js";
import type { UpdateTransactionInput } from "../../validators/transaction.validate.js";
const id = z.string().uuid();
const amount = z
    .string()
    .regex(/^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/)
    .refine((v) => Number(v) > 0);
const date = z.string().date();
export const transactionTools = (userId: string, pending: PendingAction[]) => [
    tool(
        async ({
            accountId,
            categoryId,
            amount: value,
            date: day,
            description,
        }) => {
            const action: PendingAction = {
                kind: "create_transaction",
                userId,
                args: {
                    accountId,
                    categoryId,
                    amount: value,
                    date: day,
                    ...(description !== undefined ? { description } : {}),
                    type: "INCOME",
                },
            };
            pending.push(action);
            return {
                confirmationRequired: true,
                operation: "create income transaction",
                amount: value,
                date: day,
            };
        },
        {
            name: "create_income",
            description:
                "Propose an income transaction. Requires exact confirmation before it is saved.",
            schema: z.object({
                accountId: id,
                categoryId: id,
                amount,
                date,
                description: z.string().max(500).optional(),
            }),
        },
    ),
    tool(
        async ({
            accountId,
            categoryId,
            amount: value,
            date: day,
            description,
        }) => {
            const action: PendingAction = {
                kind: "create_transaction",
                userId,
                args: {
                    accountId,
                    categoryId,
                    amount: value,
                    date: day,
                    ...(description !== undefined ? { description } : {}),
                    type: "EXPENSE",
                },
            };
            pending.push(action);
            return {
                confirmationRequired: true,
                operation: "create expense transaction",
                amount: value,
                date: day,
            };
        },
        {
            name: "create_expense",
            description:
                "Propose an expense transaction. Requires exact confirmation before it is saved.",
            schema: z.object({
                accountId: id,
                categoryId: id,
                amount,
                date,
                description: z.string().max(500).optional(),
            }),
        },
    ),
    tool(
        async ({ type, categoryId, accountId, from, to, page, limit }) =>
            transactionService.list(userId, {
                ...(type ? { type } : {}),
                ...(categoryId ? { categoryId } : {}),
                ...(accountId ? { accountId } : {}),
                ...(from ? { from } : {}),
                ...(to ? { to } : {}),
                page,
                limit,
                sortBy: "date",
                sortOrder: "desc",
            }),
        {
            name: "search_transactions",
            description:
                "Search the user's transactions with optional filters.",
            schema: z.object({
                type: z.enum(["INCOME", "EXPENSE"]).optional(),
                categoryId: id.optional(),
                accountId: id.optional(),
                from: date.optional(),
                to: date.optional(),
                page: z.number().int().min(1).default(1),
                limit: z.number().int().min(1).max(50).default(10),
            }),
        },
    ),
    tool(
        async ({ transactionId }) =>
            transactionService.get(userId, transactionId),
        {
            name: "get_transaction",
            description: "Get one owned transaction.",
            schema: z.object({ transactionId: id }),
        },
    ),
    tool(
        async ({
            transactionId,
            accountId,
            categoryId,
            type,
            amount: value,
            date: day,
            description,
        }) => {
            const input: UpdateTransactionInput = {
                ...(accountId ? { accountId } : {}),
                ...(categoryId ? { categoryId } : {}),
                ...(type ? { type } : {}),
                ...(value ? { amount: value } : {}),
                ...(day ? { date: day } : {}),
                ...(description !== undefined ? { description } : {}),
            };
            pending.push({
                kind: "update_transaction",
                userId,
                transactionId,
                input,
            });
            return {
                confirmationRequired: true,
                operation: "update transaction",
                transactionId,
            };
        },
        {
            name: "update_transaction",
            description:
                "Propose a transaction update. Requires exact confirmation before it is saved.",
            schema: z.object({
                transactionId: id,
                accountId: id.optional(),
                categoryId: id.optional(),
                type: z.enum(["INCOME", "EXPENSE"]).optional(),
                amount: amount.optional(),
                date: date.optional(),
                description: z.string().max(500).nullable().optional(),
            }),
        },
    ),
    tool(
        async ({ transactionId }) => {
            pending.push({ kind: "delete_transaction", userId, transactionId });
            return {
                confirmationRequired: true,
                operation: "delete transaction",
                transactionId,
            };
        },
        {
            name: "delete_transaction",
            description:
                "Propose deleting a transaction. Requires exact confirmation before it is deleted.",
            schema: z.object({ transactionId: id }),
        },
    ),
];
