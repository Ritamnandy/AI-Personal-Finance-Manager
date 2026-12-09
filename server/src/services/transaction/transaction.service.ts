import { ApiError } from "../../utils/apiError.js";
import { transactionRepository } from "../../repositories/transaction.repository.js";
import type { CreateTransactionInput, TransactionQuery, UpdateTransactionInput } from "../../validators/transaction.validate.js";

export class TransactionService {
    constructor(private readonly repository = transactionRepository) {}

    create(userId: string, input: CreateTransactionInput) {
        return this.repository.create(userId, input);
    }

    async list(userId: string, query: TransactionQuery) {
        const result = await this.repository.list(userId, query);
        return { ...result, page: query.page, limit: query.limit, totalPages: Math.ceil(result.total / query.limit) };
    }

    async get(userId: string, id: string) {
        const transaction = await this.repository.findById(userId, id);
        if (!transaction) throw ApiError.notFound("Transaction not found");
        return transaction;
    }

    async update(userId: string, id: string, input: UpdateTransactionInput) {
        const transaction = await this.repository.update(userId, id, input);
        if (!transaction) throw ApiError.notFound("Transaction not found");
        return transaction;
    }

    async delete(userId: string, id: string) {
        if (!await this.repository.delete(userId, id)) throw ApiError.notFound("Transaction not found");
    }
}

export const transactionService = new TransactionService();
