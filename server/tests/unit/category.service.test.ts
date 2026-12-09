import { describe, expect, mock, test } from "bun:test";
import { CategoryService } from "../../src/services/category/category.service.js";
import { CategoryType } from "../../generated/prisma/client.js";
const row = { id: "cat-1", userId: "u1", name: "Food", type: CategoryType.EXPENSE, icon: null, color: null, isActive: true, createdAt: new Date(), updatedAt: new Date() };
const makeService = () => {
    const repository = { create: mock(async () => row), list: mock(async () => [row]), find: mock(async () => row as typeof row | null), update: mock(async () => row as typeof row | null), delete: mock(async () => true) };
    return { service: new CategoryService(repository as never), repository };
};
describe("CategoryService", () => {
    test("creates and lists with authenticated ownership and search filters", async () => {
        const { service, repository } = makeService();
        await service.create("u1", { name: "Food", type: "EXPENSE" });
        await service.list("u1", { q: "food", type: "EXPENSE" });
        expect(repository.create).toHaveBeenCalledWith("u1", { name: "Food", type: "EXPENSE" });
        expect(repository.list).toHaveBeenCalledWith("u1", { q: "food", type: "EXPENSE" });
    });
    test("gets, updates, and deletes a custom category", async () => {
        const { service, repository } = makeService();
        expect(await service.get("u1", "cat-1")).toEqual(row);
        expect(await service.update("u1", "cat-1", { name: "Meals" })).toEqual(row);
        await service.delete("u1", "cat-1");
        expect(repository.delete).toHaveBeenCalledWith("u1", "cat-1");
    });
    test("does not expose missing or another user's categories", async () => {
        const { service, repository } = makeService();
        repository.find.mockImplementation(async () => null as never);
        repository.update.mockImplementation(async () => null as never);
        await expect(service.get("u2", "cat-1")).rejects.toMatchObject({ statusCode: 404 });
        await expect(service.update("u2", "cat-1", { name: "Other" })).rejects.toMatchObject({ statusCode: 404 });
    });
});
