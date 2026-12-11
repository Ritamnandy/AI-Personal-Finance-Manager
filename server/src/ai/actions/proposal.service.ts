import { ApiError } from "../../utils/apiError.js";
import { accountService } from "../../services/account/account.service.js";
import { categoryService } from "../../services/category/category.service.js";
import { transactionService } from "../../services/transaction/transaction.service.js";
import { transactionValidation } from "../../validators/transaction.validate.js";
import { budgetValidation } from "../../validators/budget.validate.js";
import type { ActionPreview, PendingAction } from "../actions.types.js";

export class ProposalService {
    async prepare(
        userId: string,
        action: PendingAction,
    ): Promise<ActionPreview> {
        if (action.userId !== userId)
            throw ApiError.forbidden("Pending action user mismatch");
        switch (action.kind) {
            case "create_transaction": {
                const input = transactionValidation.create.parse(action.args);
                await accountService.get(userId, input.accountId);
                const category = await categoryService.get(
                    userId,
                    input.categoryId,
                );
                if (category.type !== "BOTH" && category.type !== input.type)
                    throw ApiError.badRequest(
                        "Category type does not match transaction type",
                    );
                return {
                    title: `Create ${input.type.toLowerCase()} transaction`,
                    after: { ...input },
                };
            }
            case "update_transaction": {
                const input = transactionValidation.update.parse(action.input);
                const before = await transactionService.get(
                    userId,
                    action.transactionId,
                );
                if (input.accountId)
                    await accountService.get(userId, input.accountId);
                if (input.categoryId) {
                    const category = await categoryService.get(
                        userId,
                        input.categoryId,
                    );
                    const nextType = input.type ?? before.type;
                    if (category.type !== "BOTH" && category.type !== nextType)
                        throw ApiError.badRequest(
                            "Category type does not match transaction type",
                        );
                }
                return {
                    title: "Update transaction",
                    before: { ...before },
                    after: { ...before, ...input },
                };
            }
            case "delete_transaction": {
                const before = await transactionService.get(
                    userId,
                    action.transactionId,
                );
                return {
                    title: "Delete transaction",
                    before: { ...before },
                    irreversible: true,
                };
            }
            case "create_budget": {
                const input = budgetValidation.create.parse(action.args);
                if (input.categoryId) {
                    const category = await categoryService.get(
                        userId,
                        input.categoryId,
                    );
                    if (category.type !== "BOTH" && category.type !== "EXPENSE")
                        throw ApiError.badRequest(
                            "Budgets require an expense category",
                        );
                }
                return { title: "Create budget", after: { ...input } };
            }
        }
    }
}
