import { describe, expect, test } from "bun:test";
import { ApiResponse } from "../../src/utils/apiResponse.js";

describe("ApiResponse", () => {
    test("serializes a successful response", () => {
        expect(ApiResponse.created("Saved", { id: "user-1" }).toJSON()).toEqual({
            success: true,
            statusCode: 201,
            message: "Saved",
            error: null,
            data: { id: "user-1" },
            meta: {},
        });
    });

    test("calculates pagination metadata for a partial final page", () => {
        expect(ApiResponse.paginated(["a", "b"], 2, 2, 3).toJSON().meta).toEqual({
            page: 2,
            limit: 2,
            total: 3,
            totalPages: 2,
            hasNextPage: false,
            hasPrevPage: true,
        });
    });
});
