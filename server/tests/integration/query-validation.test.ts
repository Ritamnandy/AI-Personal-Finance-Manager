import { describe, expect, test } from "bun:test";
import type { NextFunction, Request, Response } from "express";
import { validate } from "../../src/middlewares/validate.middlewares.js";
import { userValidationScheme } from "../../src/validators/user.validate.js";
import { ApiError } from "../../src/utils/apiError.js";

describe("profile update validation middleware", () => {
    test("rejects attempts to change protected profile fields", () => {
        const req = { body: { fullName: "Ada Lovelace", role: "admin" } } as Request;
        const res = { locals: {} } as Response;
        let receivedError: unknown;

        validate(userValidationScheme.updateProfile)(req, res, ((error?: unknown) => {
            receivedError = error;
        }) as NextFunction);

        expect(receivedError).toBeInstanceOf(ApiError);
        expect((receivedError as ApiError).statusCode).toBe(422);
        expect((receivedError as ApiError).error).toContainEqual({
            field: "role",
            message: 'Unknown field "role" is not allowed',
        });
    });

    test("accepts and normalizes a valid profile update", () => {
        const req = { body: { fullName: "  Ada Lovelace " } } as Request;
        const res = { locals: {} } as Response;
        let nextCalled = false;
        let receivedError: unknown;

        validate(userValidationScheme.updateProfile)(req, res, ((error?: unknown) => {
            nextCalled = true;
            receivedError = error;
        }) as NextFunction);

        expect(nextCalled).toBe(true);
        expect(receivedError).toBeUndefined();
        expect(req.body).toEqual({ fullName: "Ada Lovelace" });
    });
});
