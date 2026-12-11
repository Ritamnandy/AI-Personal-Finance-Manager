import { describe, expect, test } from "bun:test";
import { errorDetails } from "../../src/observability/error-details.js";

describe("development error log details", () => {
    test("includes stacks when requested and redacts credentials", () => {
        const error = new Error(
            "Request failed with password=private-value and Bearer abc.def.ghi",
        );
        const details = errorDetails(error, true);

        expect(details.errorName).toBe("Error");
        expect(details.errorMessage).toContain("password=[REDACTED]");
        expect(details.errorMessage).toContain("Bearer [REDACTED]");
        expect(details.stack).toContain("Error: Request failed");
        expect(details.stack).not.toContain("private-value");
        expect(details.stack).not.toContain("abc.def.ghi");
    });

    test("omits stacks for expected client errors", () => {
        const details = errorDetails(new Error("Invalid request"));

        expect(details.errorMessage).toBe("Invalid request");
        expect("stack" in details).toBe(false);
    });

    test("redacts credentials embedded in connection URLs", () => {
        const details = errorDetails(
            new Error(
                "Connection failed at postgres://dbuser:dbpass@localhost:5432/app",
            ),
        );

        expect(details.errorMessage).toContain(
            "postgres://[REDACTED]@localhost",
        );
        expect(details.errorMessage).not.toContain("dbpass");
    });
});
