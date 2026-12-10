import type { CreateTransactionInput, UpdateTransactionInput } from "../validators/transaction.validate.js";
import type { BudgetCreate } from "../validators/budget.validate.js";

export type PendingAction =
    | {
        kind: "create_transaction";
        userId: string;
        args: CreateTransactionInput
    }
    | {
        kind: "update_transaction";
        userId: string;
        transactionId: string;
        input: UpdateTransactionInput
    }
    | {
        kind: "delete_transaction";
        userId: string;
        transactionId: string
    }
    | {
        kind: "create_budget";
        userId: string;
        args: BudgetCreate
    };

/** Server-built description of what a pending action will do. Shown to the user instead of LLM prose. */
export type ActionPreview = {
    title: string;
    before?: Record<string, unknown>;
    after?: Record<string, unknown>;
    irreversible?: boolean;
};

export type StoredPendingAction = PendingAction & { token: string; expiresAt: string; preview?: ActionPreview };
