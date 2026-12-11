import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { reportService } from "../../services/report/report.service.js";
export const reportTools = (userId: string) => [
    tool(async ({ month }) => reportService.monthly(userId, month), {
        name: "generate_monthly_report",
        description: "Generate and persist a factual monthly financial report.",
        schema: z.object({
            month: z
                .string()
                .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
                .optional(),
        }),
    }),
];
