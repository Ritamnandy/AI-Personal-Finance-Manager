import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { accountService } from "../../services/account/account.service.js";


export const accountTools = ( userId: string ) => [
    tool( async () => accountService.list( userId ),
        {
            name: "get_accounts",
            description:
                "Read-only. List ALL of the authenticated user's accounts, each with its id, name, " +
                "currency and current balance. Use this to: answer questions about the user's accounts or " +
                "overall balances; find an account's id from a name the user gave (for example 'my savings'); " +
                "or check which accounts exist before a transaction, budget or report call. " +
                "Balances are decimal strings in each account's own currency, so never add them across " +
                "currencies. Takes no arguments. Returns an empty list if the user has no accounts.",
            schema: z.object( {} )
        } ),
    tool( async ( { accountId } ) => accountService.get( userId, accountId ),
        {
            name: "get_account_balance",
            description:
                "Read-only. Get the current balance and details of ONE account the user owns, identified by " +
                "its id. Use this when you already have the account's id and need its up-to-date balance " +
                "(for example, to verify an account before a write). If you only have an account name, call " +
                "get_accounts first and take the id from the result. Never guess or ask the user for an id. " +
                "The balance is a decimal string in the account's own currency. " +
                "Returns a not-found error if the id doesn't exist or isn't owned by the user; in that case, " +
                "re-check with get_accounts rather than retrying the same id.",
            schema: z.object( {
                accountId: z
                    .string()
                    .uuid()
                    .describe( "UUID of the account, taken from a get_accounts result in this conversation." )
            } )
        } ),
];
