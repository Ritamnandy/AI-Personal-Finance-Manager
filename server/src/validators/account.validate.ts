import { z } from "zod";

const accountType = z.enum(["CASH", "BANK", "SAVINGS", "CREDIT_CARD", "INVESTMENT", "OTHER"]);
const currency = z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Currency must be a 3-letter code");
const money = z.string().regex(/^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/, "Amount must be a non-negative decimal with at most 2 decimal places");
const id = z.string().uuid();

const createAccount = z.object({
    name: z.string().trim().min(1).max(80),
    type: accountType,
    currency: currency.optional(),
    openingBalance: money.optional(),
}).strict();

const updateAccount = z.object({
    name: z.string().trim().min(1).max(80).optional(),
    type: accountType.optional(),
    currency: currency.optional(),
}).strict().refine((data) => Object.keys(data).length > 0, "At least one field is required to update");

const accountParams = z.object({ id }).strict();

export const accountValidation = { create: createAccount, update: updateAccount, params: accountParams };
export type CreateAccountInput = z.infer<typeof createAccount>;
export type UpdateAccountInput = z.infer<typeof updateAccount>;
