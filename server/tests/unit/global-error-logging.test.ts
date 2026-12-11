import { describe, expect, spyOn, test } from "bun:test";
import type { NextFunction, Request, Response } from "express";
import { errorHandler } from "../../src/middlewares/global.middlewares.js";
import { ApiError } from "../../src/utils/apiError.js";
import { logger } from "../../src/utils/logger.js";

function responseMock() {
    return {
        locals: {} as Record<string, unknown>,
        statusCode: 0,
        body: undefined as unknown,
        status(code: number) {
            this.statusCode = code;
            return this;
        },
        json(body: unknown) {
            this.body = body;
            return this;
        },
    };
}

function requestMock() {
    return {
        method: "GET",
        path: "/api/v1/private",
        originalUrl: "/api/v1/private?token=should-not-be-logged",
        requestId: "request-test-1",
    } as Request;
}

describe("global error terminal logging", () => {
    test("logs handled client errors as warnings without stacks or query data", () => {
        const warn = spyOn(logger, "warn").mockImplementation(() => logger);
        const response = responseMock();

        errorHandler(
            ApiError.badRequest("Invalid request"),
            requestMock(),
            response as unknown as Response,
            (() => {}) as NextFunction,
        );

        expect(response.statusCode).toBe(400);
        expect(response.locals.errorLogged).toBe(true);
        expect(warn.mock.calls[0]?.[0]).toMatchObject({
            requestId: "request-test-1",
            method: "GET",
            path: "/api/v1/private",
            statusCode: 400,
            errorMessage: "Invalid request",
        });
        expect(JSON.stringify(warn.mock.calls[0]?.[0])).not.toContain(
            "should-not-be-logged",
        );
        warn.mockRestore();
    });

    test("logs unexpected server errors with a redacted stack", () => {
        const errorLog = spyOn(logger, "error").mockImplementation(
            () => logger,
        );
        const response = responseMock();

        errorHandler(
            new Error("Database failed password=private-value"),
            requestMock(),
            response as unknown as Response,
            (() => {}) as NextFunction,
        );

        expect(response.statusCode).toBe(500);
        expect(response.locals.errorLogged).toBe(true);
        expect(errorLog.mock.calls[0]?.[0]).toMatchObject({
            operation: "GET /api/v1/private",
            requestId: "request-test-1",
            errorName: "Error",
            errorMessage: "Database failed password=[REDACTED]",
        });
        expect(errorLog.mock.calls[0]?.[0]).toHaveProperty("stack");
        expect(JSON.stringify(errorLog.mock.calls[0]?.[0])).not.toContain(
            "private-value",
        );
        errorLog.mockRestore();
    });
});
