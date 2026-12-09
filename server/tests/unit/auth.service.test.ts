import { describe, expect, mock, test } from "bun:test";
import { ApiError } from "../../src/utils/apiError.js";

mock.module("../../src/repositories/cache.ripository.js", () => ({ cacheRepository: {} }));
mock.module("../../src/repositories/auth.repository.js", () => ({ authRepository: {} }));
mock.module("../../src/repositories/email_repository.repository.js", () => ({ emailQueueRepository: {} }));
const { AuthService } = await import("../../src/services/auth/auth.service.js");

const makeService = (overrides: Record<string, unknown> = {}) => {
    const cache = {
        get: mock(async () => null as string | null),
        set: mock(async () => {}),
        delete: mock(async () => 1),
        setIfNotExists: mock(async () => true), ttl: mock(async () => 0), incr: mock(async () => 1),
        keepAlive: mock(async () => {}), getAndDelete: mock(async () => null as string | null),
        ...((overrides.cache as object | undefined) ?? {}),
    };
    const repository = {
        getUserById: mock(async () => null), getUserByEmail: mock(async () => null),
        setRefreshToken: mock(async () => true), createUser: mock(async () => null),
        logout: mock(async () => true), resetPasswordAndRevokeSessions: mock(async () => true),
        getUserByGoogleId: mock(async () => null), loginWithGoogle: mock(async () => null),
        linkWithGoogle: mock(async () => null), rotateRefreshToken: mock(async () => true),
        getAuthUserById: mock(async () => null),
        ...((overrides.repository as object | undefined) ?? {}),
    };
    const mail = {
        VerificationMail: mock(async () => {}), ResetPasswordMail: mock(async () => {}),
        WellcomeMail: mock(async () => {}), PasswordChangedMail: mock(async () => {}),
    };
    const otp = {
        issue: mock(async () => ({ ok: true as const, otp: "123456" })),
        verify: mock(async () => true), revoke: mock(async () => {}),
    };
    return { service: new AuthService(cache as never, repository as never, mail as never, otp as never), cache, repository, mail, otp };
};

describe("AuthService", () => {
    test("rejects registration for an existing email before issuing an OTP", async () => {
        const { service, repository, otp } = makeService({ repository: { getUserByEmail: mock(async () => ({ id: "u1" })) } });
        await expect(service.registerUser({ email: "ada@example.com", fullName: "Ada Lovelace", password: "StrongPass1!" })).rejects.toMatchObject({ statusCode: 409 });
        expect(otp.issue).not.toHaveBeenCalled();
        expect(repository.getUserByEmail).toHaveBeenCalledWith("ada@example.com");
    });

    test("rejects expired registration sessions", async () => {
        const { service } = makeService();
        await expect(service.verifyAndCreateUser({ email: "ada@example.com", otp: "123456" })).rejects.toMatchObject({ statusCode: 400 });
    });

    test("rejects invalid credentials", async () => {
        const { service } = makeService();
        await expect(service.loginUser({ email: "ada@example.com", password: "wrong" })).rejects.toMatchObject({ statusCode: 401 });
    });

    test("invalidates the profile cache after logout", async () => {
        const { service, cache } = makeService();
        await service.logout("user-1");
        expect(cache.delete).toHaveBeenCalledWith("user-profile:user-1");
    });

    test("rejects malformed refresh tokens", async () => {
        const { service, repository } = makeService();
        await expect(service.refreshAccessToken("not-a-jwt")).rejects.toBeInstanceOf(ApiError);
        expect(repository.getUserById).not.toHaveBeenCalled();
    });

    test("returns the same generic reset response for an unknown email", async () => {
        const { service, repository, otp } = makeService();
        const result = await service.forgotPassword({ email: "unknown@example.com" });
        expect(result.message).toContain("If an account exists");
        expect(result.rawToken).toHaveLength(128);
        expect(otp.issue).toHaveBeenCalledWith("unknown@example.com", "reset-password");
        expect(repository.getUserByEmail).toHaveBeenCalledWith("unknown@example.com");
    });

    test("rejects an unknown reset token before verifying an OTP", async () => {
        const { service, otp } = makeService();
        await expect(service.resetPassword({ token: "invalid", otp: "123456", password: "StrongPass1!" })).rejects.toMatchObject({ statusCode: 400 });
        expect(otp.verify).not.toHaveBeenCalled();
    });

    test("rejects unverified Google accounts", async () => {
        const user = { id: "u1", email: "ada@example.com", fullName: "Ada", avatar: null, isVerified: false, googleId: "g1" };
        const { service } = makeService({ repository: { getUserByGoogleId: mock(async () => user) } });
        await expect(service.googleLogin({ googleId: "g1", email: "ada@example.com", name: "Ada", profileImage: null, isEmailVerified: true })).rejects.toMatchObject({ statusCode: 403 });
    });
});
