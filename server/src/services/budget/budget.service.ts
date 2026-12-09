import { ApiError } from "../../utils/apiError.js";
import { budgetRepository } from "../../repositories/budget.repository.js";
import type { BudgetCreate, BudgetUpdate } from "../../validators/budget.validate.js";
export class BudgetService {
    constructor(private readonly repository = budgetRepository) {}
    create(userId: string, input: BudgetCreate) { return this.repository.create(userId, input); }
    list(userId: string, month?: string) { return this.repository.list(userId, month); }
    async get(userId: string, id: string) { const row = await this.repository.find(userId, id); if (!row) throw ApiError.notFound("Budget not found"); return row; }
    async update(userId: string, id: string, input: BudgetUpdate) { const row = await this.repository.update(userId, id, input); if (!row) throw ApiError.notFound("Budget not found"); return row; }
    async delete(userId: string, id: string) { if (!await this.repository.delete(userId, id)) throw ApiError.notFound("Budget not found"); }
    async progress(userId: string, id: string) { const result = await this.repository.progress(userId, id); if (!result) throw ApiError.notFound("Budget not found"); return result; }
    summary(userId: string, month?: string) { return this.repository.summary(userId, month); }
}
export const budgetService = new BudgetService();
