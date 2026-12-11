import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { categoryService } from "../../services/category/category.service.js";
export const categoryTools = (userId: string) => [
    tool(
        async ({ q, type }) =>
            categoryService.list(userId, {
                ...(q ? { q } : {}),
                ...(type ? { type } : {}),
            }),
        {
            name: "search_categories",
            description:
                "Find active system or user-owned categories by name and type.",
            schema: z.object({
                q: z.string().max(60).optional(),
                type: z.enum(["INCOME", "EXPENSE", "BOTH"]).optional(),
            }),
        },
    ),
];
