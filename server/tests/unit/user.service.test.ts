import { beforeEach, describe, expect, mock, test } from "bun:test";
import { userProfileCacheKey } from "../../src/utils/redis.key.js";
import { ApiError } from "../../src/utils/apiError.js";

mock.module("../../src/repositories/user.repository.js", () => ({ userRepository: {} }));
mock.module("../../src/repositories/cache.ripository.js", () => ({ cacheRepository: {} }));
const { UserService } = await import("../../src/services/user/user.service.js");

const profile = {
    id: "user-1", fullName: "Ada Lovelace", email: "ada@example.com", avatar: null,
    isVerified: true, createdAt: new Date("2025-01-01T00:00:00Z"), updatedAt: new Date("2025-01-01T00:00:00Z"),
};

describe("UserService", () => {
    let repository: { getProfile: ReturnType<typeof mock>; updateProfile: ReturnType<typeof mock>; updateProfileImage: ReturnType<typeof mock> };
    let cache: { get: ReturnType<typeof mock>; set: ReturnType<typeof mock>; delete: ReturnType<typeof mock> };
    let service: InstanceType<typeof UserService>;

    beforeEach(() => {
        repository = { getProfile: mock(async () => profile), updateProfile: mock(async () => profile), updateProfileImage: mock(async () => ({ user: profile, previousPublicId: null })) };
        cache = { get: mock(async () => null as string | null), set: mock(async () => {}), delete: mock(async () => 1) };
        service = new UserService(repository as never, cache as never);
    });

    test("loads from repository and caches a profile on a miss", async () => {
        expect(await service.getCurrentUser("user-1")).toEqual(profile);
        expect(cache.set).toHaveBeenCalledWith(userProfileCacheKey("user-1"), JSON.stringify(profile), 300);
    });

    test("returns a valid cached profile without a repository read", async () => {
        cache.get = mock(async () => JSON.stringify(profile));
        expect(await service.getCurrentUser("user-1")).toEqual(JSON.parse(JSON.stringify(profile)));
        expect(repository.getProfile).not.toHaveBeenCalled();
    });

    test("returns not found when the profile is absent", async () => {
        repository.getProfile = mock(async () => null);
        await expect(service.getCurrentUser("missing")).rejects.toMatchObject({ statusCode: 404 });
    });

    test("invalidates the cached profile after an update", async () => {
        await service.updateProfile("user-1", { fullName: "Ada Lovelace" });
        expect(cache.delete).toHaveBeenCalledWith(userProfileCacheKey("user-1"));
    });

    test("does not mask a missing user on update", async () => {
        repository.updateProfile = mock(async () => null);
        await expect(service.updateProfile("missing", { fullName: "Ada Lovelace" })).rejects.toBeInstanceOf(ApiError);
    });
});
