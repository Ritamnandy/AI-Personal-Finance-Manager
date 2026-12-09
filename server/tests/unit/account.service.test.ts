import { describe, expect, mock, test } from "bun:test";
import { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../../src/utils/apiError.js";
import { AccountService } from "../../src/services/account/account.service.js";

const account = { id: "acc-1", userId: "user-1", name: "Daily", type: "BANK", currency: "INR", balance: new Prisma.Decimal("25.00"), createdAt: new Date(), updatedAt: new Date() };
const makeService = () => {
    const repository = {
        create: mock(async () => account), list: mock(async () => [account]),
        findById: mock(async (userId: string) => userId === account.userId ? account : null), update: mock(async () => account as typeof account | null), delete: mock(async () => true),
    };
    return { service: new AccountService(repository as never), repository };
};

describe("AccountService", () => {
    test("creates an account for the authenticated user", async () => {
        const { service, repository } = makeService();
        await service.create("user-1", { name: "Daily", type: "BANK", openingBalance: "25.00" });
        expect(repository.create).toHaveBeenCalledWith("user-1", { name: "Daily", type: "BANK", openingBalance: "25.00" });
    });

    test("lists only the requesting user's accounts", async () => {
        const { service, repository } = makeService();
        expect(await service.list("user-1")).toEqual([account]);
        expect(repository.list).toHaveBeenCalledWith("user-1");
    });

    test("returns not found for an account outside the user's scope", async () => {
        const { service } = makeService();
        await expect(service.get("another-user", "acc-1")).rejects.toBeInstanceOf(ApiError);
    });

    test("updates accounts and rejects missing records", async () => {
        const { service, repository } = makeService();
        expect(await service.update("user-1", "acc-1", { name: "Main" })).toEqual(account);
        repository.update.mockImplementation(async () => null);
        await expect(service.update("user-1", "missing", { name: "Main" })).rejects.toMatchObject({ statusCode: 404 });
    });

    test("deletes an account and reports missing records", async () => {
        const { service, repository } = makeService();
        await service.delete("user-1", "acc-1");
        repository.delete.mockImplementation(async () => false);
        await expect(service.delete("user-1", "missing")).rejects.toMatchObject({ statusCode: 404 });
    });
});
