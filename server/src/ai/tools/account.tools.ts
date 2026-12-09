import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { accountService } from "../../services/account/account.service.js";
export const accountTools = (userId: string) => [
    tool(async () => accountService.list(userId), { name: "get_accounts", description: "List the authenticated user's accounts and balances.", schema: z.object({}) }),
    tool(async ({ accountId }) => accountService.get(userId, accountId), { name: "get_account_balance", description: "Get one owned account and its balance.", schema: z.object({ accountId: z.string().uuid() }) }),
];
