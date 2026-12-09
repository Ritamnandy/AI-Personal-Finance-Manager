import { z } from "zod";

const id = z.string().uuid();
const money = z.string().regex(/^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/, "Amount must be a positive decimal with at most 2 decimal places").refine((value) => Number(value) > 0, "Amount must be greater than zero");
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD").refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}, "Date is invalid");

const createTransaction = z.object({
    accountId: id,
    categoryId: id,
    type: z.enum(["INCOME", "EXPENSE"]),
    amount: money,
    description: z.string().trim().max(500).optional(),
    date,
}).strict();

const updateTransaction = z.object({
    accountId: id.optional(),
    categoryId: id.optional(),
    type: z.enum(["INCOME", "EXPENSE"]).optional(),
    amount: money.optional(),
    description: z.string().trim().max(500).nullable().optional(),
    date: date.optional(),
}).strict().refine((data) => Object.keys(data).length > 0, "At least one field is required to update");

const transactionParams = z.object({ id }).strict();
const transactionQuery = z.object({
    type: z.enum(["INCOME", "EXPENSE"]).optional(),
    categoryId: id.optional(),
    accountId: id.optional(),
    from: date.optional(),
    to: date.optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sortBy: z.enum(["date", "amount", "createdAt"]).default("date"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
}).strict().refine((query) => !query.from || !query.to || query.from <= query.to, {
    message: "from must be on or before to", path: ["from"],
});

export const transactionValidation = { create: createTransaction, update: updateTransaction, params: transactionParams, query: transactionQuery };
export type CreateTransactionInput = z.infer<typeof createTransaction>;
export type UpdateTransactionInput = z.infer<typeof updateTransaction>;
export type TransactionQuery = z.infer<typeof transactionQuery>;
