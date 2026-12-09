import { ApiError } from "../../utils/apiError.js";
import { accountRepository } from "../../repositories/account.repository.js";
import type { CreateAccountInput, UpdateAccountInput } from "../../validators/account.validate.js";

export class AccountService {
    constructor(private readonly repository = accountRepository) {}

    create(userId: string, input: CreateAccountInput) {
        return this.repository.create(userId, input);
    }

    list(userId: string) {
        return this.repository.list(userId);
    }

    async get(userId: string, id: string) {
        const account = await this.repository.findById(userId, id);
        if (!account) throw ApiError.notFound("Account not found");
        return account;
    }

    async update(userId: string, id: string, input: UpdateAccountInput) {
        const account = await this.repository.update(userId, id, input);
        if (!account) throw ApiError.notFound("Account not found");
        return account;
    }

    async delete(userId: string, id: string) {
        if (!await this.repository.delete(userId, id)) throw ApiError.notFound("Account not found");
    }
}

export const accountService = new AccountService();
