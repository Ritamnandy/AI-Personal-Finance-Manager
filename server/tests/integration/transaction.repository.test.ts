import { beforeEach, describe, expect, mock, test } from "bun:test";
import { Prisma } from "../../generated/prisma/client.js";
import type { CreateTransactionInput, UpdateTransactionInput } from "../../src/validators/transaction.validate.js";

const initialAccounts = [{ id: "a1", userId: "u1", balance: new Prisma.Decimal("100.00") }, { id: "a2", userId: "u1", balance: new Prisma.Decimal("20.00") }];
let accounts = initialAccounts.map((account) => ({ ...account }));
let transactions: Array<Record<string, unknown>> = [];
let failNextCreate = false;

const transactionClient = {
    $queryRaw: async (parts: TemplateStringsArray, ...values: unknown[]) => {
        const [accountId, userId] = values;
        return accounts.filter((account) => account.id === accountId && account.userId === userId).map(({ id }) => ({ id }));
    },
    account: {
        updateMany: async ({ where, data }: { where: { id: string; userId: string; balance?: { gte: InstanceType<typeof Prisma.Decimal> } }; data: { balance: { increment?: InstanceType<typeof Prisma.Decimal>; decrement?: InstanceType<typeof Prisma.Decimal> } } }) => {
            const account = accounts.find((item) => item.id === where.id && item.userId === where.userId);
            if (!account || (where.balance && account.balance.lessThan(where.balance.gte))) return { count: 0 };
            const amount = data.balance.increment ?? data.balance.decrement!;
            account.balance = data.balance.increment ? account.balance.plus(amount) : account.balance.minus(amount);
            return { count: 1 };
        },
    },
    category: { findFirst: async ({ where }: { where: { id: string; OR: Array<{ userId: string | null }>; type: { in: string[] } } }) => where.id === "c1" && where.type.in.includes("EXPENSE") || where.id === "c1" ? { id: "c1" } : null },
    transaction: {
        create: async ({ data }: { data: Record<string, unknown> }) => {
            if (failNextCreate) { failNextCreate = false; throw new Error("simulated insert failure"); }
            const record = { id: `t${transactions.length + 1}`, deletedAt: null, ...data };
            transactions.push(record);
            return record;
        },
        findFirst: async ({ where }: { where: { id: string; userId: string; deletedAt?: null } }) => transactions.find((item) => item.id === where.id && item.userId === where.userId && (!where.deletedAt || item.deletedAt === null)) ?? null,
        update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
            const record = transactions.find((item) => item.id === where.id)!;
            Object.assign(record, data);
            return record;
        },
    },
};

const prismaStub = {
    $transaction: async <T>(operation: ((tx: typeof transactionClient) => Promise<T>) | unknown[]) => {
        if (Array.isArray(operation)) throw new Error("Array transaction not expected in these tests");
        const accountsSnapshot = accounts.map((account) => ({ ...account }));
        const transactionsSnapshot = transactions.map((record) => ({ ...record }));
        try { return await (operation as (tx: typeof transactionClient) => Promise<T>)(transactionClient); }
        catch (error) { accounts = accountsSnapshot; transactions = transactionsSnapshot; throw error; }
    },
};

mock.module("../../src/config/prisma.config.js", () => ({ prisma: prismaStub }));
const { TransactionRepository } = await import("../../src/repositories/transaction.repository.js");
const repository = new TransactionRepository();

const input = (type: "INCOME" | "EXPENSE", amount: string): CreateTransactionInput => ({
    accountId: "a1", categoryId: "c1", type, amount, date: "2026-01-10",
});

describe("transaction repository financial consistency", () => {
    beforeEach(() => {
        accounts = initialAccounts.map((account) => ({ ...account }));
        transactions = [];
        failNextCreate = false;
    });

    test("credits income using exact decimal arithmetic", async () => {
        await repository.create("u1", input("INCOME", "0.10"));
        expect(accounts[0]!.balance.toString()).toBe("100.1");
    });

    test("debits expenses and rejects overdrafts", async () => {
        await repository.create("u1", input("EXPENSE", "99.99"));
        expect(accounts[0]!.balance.toString()).toBe("0.01");
        await expect(repository.create("u1", input("EXPENSE", "0.02"))).rejects.toMatchObject({ statusCode: 409 });
        expect(accounts[0]!.balance.toString()).toBe("0.01");
    });

    test("rejects accounts owned by another user", async () => {
        await expect(repository.create("other-user", input("INCOME", "1.00"))).rejects.toMatchObject({ statusCode: 404 });
    });

    test("reverses the old effect and applies the updated transaction", async () => {
        const created = await repository.create("u1", input("EXPENSE", "10.00"));
        await repository.update("u1", created.id as string, { type: "INCOME", amount: "5.25" } satisfies UpdateTransactionInput);
        expect(accounts[0]!.balance.toString()).toBe("105.25");
    });

    test("reverses the balance when soft deleting a transaction", async () => {
        const created = await repository.create("u1", input("EXPENSE", "10.00"));
        expect(await repository.delete("u1", created.id as string)).toBe(true);
        expect(accounts[0]!.balance.toString()).toBe("100");
        expect(transactions[0]!.deletedAt).toBeInstanceOf(Date);
    });

    test("rolls back balance changes when transaction persistence fails", async () => {
        failNextCreate = true;
        await expect(repository.create("u1", input("EXPENSE", "10.00"))).rejects.toMatchObject({ statusCode: 500, message: "Database operation failed, please try again later" });
        expect(accounts[0]!.balance.toString()).toBe("100");
        expect(transactions).toHaveLength(0);
    });
});
