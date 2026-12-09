import { z } from "zod";
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const range = z.object({ from: z.string().date(), to: z.string().date() }).strict().refine((v) => v.from <= v.to, { path: ["from"], message: "from must be on or before to" });
export const analyticsValidation = { monthQuery: z.object({ month: month.optional() }).strict(), rangeQuery: range };
export type DateRangeInput = z.infer<typeof range>;
