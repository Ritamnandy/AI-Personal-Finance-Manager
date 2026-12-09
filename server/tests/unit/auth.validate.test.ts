import { describe, expect, test } from "bun:test";
import { valivationScheme } from "../../src/validators/auth.validate.js";

describe("auth validation schemas", () => {
    test("normalizes a valid registration email and name", () => {
        const result = valivationScheme.register.safeParse({
            fullName: "  Ada Lovelace ",
            email: " ADA@EXAMPLE.COM ",
            password: "StrongPass1!",
        });

        expect(result.success).toBe(true);
        if (result.success) {
            expect(result.data).toEqual({
                fullName: "Ada Lovelace",
                email: "ada@example.com",
                password: "StrongPass1!",
            });
        }
    });

    test("rejects weak passwords and undeclared client fields", () => {
        const result = valivationScheme.register.safeParse({
            fullName: "Ada Lovelace",
            email: "ada@example.com",
            password: "password",
            role: "admin",
        });

        expect(result.success).toBe(false);
    });
});
