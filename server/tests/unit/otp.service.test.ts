import { beforeEach, describe, expect, test } from "bun:test";
import { OtpService } from "../../src/services/auth/otp.service.js";
import { otpAttemptsKey, otpCooldownKey, otpIssueCountKey, otpKey } from "../../src/utils/redis.key.js";

function memoryCache() {
    const values = new Map<string, string>();
    const cache = {
        values,
        set: async (key: string, value: string) => { values.set(key, value); },
        get: async (key: string) => values.get(key) ?? null,
        delete: async (key: string) => Number(values.delete(key)),
        keepAlive: async () => {},
        setIfNotExists: async (key: string, value: string) => {
            if (values.has(key)) return false;
            values.set(key, value);
            return true;
        },
        ttl: async () => 17,
        incr: async (key: string) => {
            const count = Number(values.get(key) ?? 0) + 1;
            values.set(key, String(count));
            return count;
        },
        getAndDelete: async (key: string) => {
            const value = values.get(key) ?? null;
            values.delete(key);
            return value;
        },
    };
    return cache;
}

describe("OtpService", () => {
    let cache: ReturnType<typeof memoryCache>;
    let service: OtpService;

    beforeEach(() => {
        cache = memoryCache();
        service = new OtpService(cache);
    });

    test("issues a six-digit code and stores only its protected digest", async () => {
        const result = await service.issue("ada@example.com", "register");
        expect(result.ok).toBe(true);
        if (result.ok) {
            expect(result.otp).toMatch(/^\d{6}$/);
            expect(cache.values.get(otpKey("register", "ada@example.com"))).not.toBe(result.otp);
        }
    });

    test("reports the existing cooldown", async () => {
        cache.values.set(otpCooldownKey("register", "ada@example.com"), "1");
        expect(await service.issue("ada@example.com", "register")).toEqual({ ok: false, retryAfterSeconds: 17 });
    });

    test("rejects malformed codes without consuming an attempt", async () => {
        expect(await service.verify("ada@example.com", "12x", "register")).toBe(false);
        expect(cache.values.has(otpAttemptsKey("register", "ada@example.com"))).toBe(false);
    });

    test("verifies and consumes a valid code exactly once", async () => {
        const issued = await service.issue("ada@example.com", "reset-password");
        if (!issued.ok) throw new Error("Expected code issuance");
        expect(await service.verify("ada@example.com", issued.otp, "reset-password")).toBe(true);
        expect(await service.verify("ada@example.com", issued.otp, "reset-password")).toBe(false);
        expect(cache.values.has(otpKey("reset-password", "ada@example.com"))).toBe(false);
        expect(cache.values.has(otpIssueCountKey("reset-password", "ada@example.com"))).toBe(false);
    });
});
