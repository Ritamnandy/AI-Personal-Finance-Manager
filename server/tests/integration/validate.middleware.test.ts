import { describe, expect, test } from "bun:test";
import type { NextFunction, Request, Response } from "express";
import { validate } from "../../src/middlewares/validate.middlewares.js";
import { valivationScheme } from "../../src/validators/auth.validate.js";
import { ApiError } from "../../src/utils/apiError.js";

function runValidation(body: unknown) {
    const req = { body } as Request;
    const res = { locals: {} } as Response;
    let nextError: unknown;
    let nextCalled = false;
    const next: NextFunction = ((error?: unknown) => {
        nextCalled = true;
        nextError = error;
    }) as NextFunction;

    validate(valivationScheme.login)(req, res, next);
    return { req, nextCalled, nextError };
}

describe("validate middleware with login schema", () => {
    test("passes sanitized data to the next handler", () => {
        const result = runValidation({ email: " USER@EXAMPLE.COM ", password: "legacy" });

        expect(result.nextCalled).toBe(true);
        expect(result.nextError).toBeUndefined();
        expect(result.req.body).toEqual({ email: "user@example.com", password: "legacy" });
    });

    test("rejects malformed bodies and reports a client error", () => {
        const result = runValidation([]);

        expect(result.nextCalled).toBe(true);
        expect(result.nextError).toBeInstanceOf(ApiError);
        expect((result.nextError as ApiError).statusCode).toBe(400);
    });
});
