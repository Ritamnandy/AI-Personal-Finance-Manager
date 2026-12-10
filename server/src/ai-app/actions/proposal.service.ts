import { accountService } from "../../services/account/account.service.js";
import { transactionService } from "../../services/transaction/transaction.service.js";
import { transactionValidation } from "../../validators/transaction.validate.js";
import { budgetValidation } from "../../validators/budget.validate.js";
import type { ActionPreview, PendingAction } from "../actions.types.js";

/**
 * Validates a proposed write and snapshots the affected records BEFORE the user is asked to confirm.
 * Throws ApiError (validation / not found / forbidden) so a doomed action is never offered.
 */
export class ProposalService
{
    async prepare ( userId: string, action: PendingAction ): Promise<ActionPreview>
    {
        if ( action.userId !== userId ) throw new Error( "Pending action does not belong to the authenticated user" );
        switch ( action.kind )
        {
            case "create_transaction": {
                const input = transactionValidation.create.parse( action.args );
                await accountService.get( userId, input.accountId ); // ownership check
                return { title: `Create ${ String( input.type ).toLowerCase() } transaction`, after: { ...input } };
            }
            case "update_transaction": {
                const input = transactionValidation.update.parse( action.input );
                const before = await transactionService.get( userId, action.transactionId );
                return { title: "Update transaction", before: { ...before }, after: { ...before, ...input } };
            }
            case "delete_transaction": {
                const before = await transactionService.get( userId, action.transactionId );
                return { title: "Delete transaction", before: { ...before }, irreversible: true };
            }
            case "create_budget": {
                const input = budgetValidation.create.parse( action.args );
                return { title: "Create budget", after: { ...input } };
            }
        }
    }
}
