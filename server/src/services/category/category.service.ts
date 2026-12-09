import { ApiError } from "../../utils/apiError.js";
import { categoryRepository } from "../../repositories/category.repository.js";
import type { CategoryCreate, CategoryUpdate } from "../../validators/category.validate.js";
export class CategoryService {
    constructor(private readonly repository = categoryRepository) {}
    create(userId: string, input: CategoryCreate) { return this.repository.create(userId, input); }
    list(userId: string, query: { q?: string; type?: "INCOME" | "EXPENSE" | "BOTH" }) { return this.repository.list(userId, query); }
    async get(userId: string, id: string) { const item = await this.repository.find(userId, id); if (!item) throw ApiError.notFound("Category not found"); return item; }
    async update(userId: string, id: string, input: CategoryUpdate) { const item = await this.repository.update(userId, id, input); if (!item) throw ApiError.notFound("Category not found"); return item; }
    async delete(userId: string, id: string) { if (!await this.repository.delete(userId, id)) throw ApiError.notFound("Category not found"); }
}
export const categoryService = new CategoryService();
