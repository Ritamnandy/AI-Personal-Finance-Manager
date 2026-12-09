import type { CreateTransactionInput, UpdateTransactionInput } from "../validators/transaction.validate.js";
import type { BudgetCreate } from "../validators/budget.validate.js";
export type PendingAction =
    | { kind: "create_transaction"; userId: string; args: CreateTransactionInput }
    | { kind: "update_transaction"; userId: string; transactionId: string; input: UpdateTransactionInput }
    | { kind: "delete_transaction"; userId: string; transactionId: string }
    | { kind: "create_budget"; userId: string; args: BudgetCreate };
export type StoredPendingAction = PendingAction & { token: string; expiresAt: string };
