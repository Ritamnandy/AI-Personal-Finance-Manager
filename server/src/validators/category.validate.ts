import { z } from "zod";
const id = z.string().uuid();
const categoryType = z.enum(["INCOME", "EXPENSE", "BOTH"]);
const fields = {
    name: z.string().trim().min(1).max(60),
    type: categoryType,
    icon: z.string().trim().max(40).nullable().optional(),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(),
};
const create = z.object(fields).strict();
const update = z.object({ name: fields.name.optional(), type: categoryType.optional(), icon: fields.icon, color: fields.color }).strict().refine((v) => Object.keys(v).length > 0);
const params = z.object({ id }).strict();
const query = z.object({ q: z.string().trim().max(60).optional(), type: categoryType.optional() }).strict();
export const categoryValidation = { create, update, params, query };
export type CategoryCreate = z.infer<typeof create>;
export type CategoryUpdate = z.infer<typeof update>;
