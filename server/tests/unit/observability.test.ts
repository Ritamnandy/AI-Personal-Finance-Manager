import { describe, expect, test } from "bun:test";
import { captureError, configureErrorReporter } from "../../src/observability/error-tracking.js";
import { metrics } from "../../src/observability/metrics.js";

describe("observability safeguards", () => {
    test("reports only sanitized error metadata to a configured reporter", () => {
        let reported: unknown;
        configureErrorReporter((error, context) => { reported = { error, context }; });
        captureError(new Error("password=private-value"), { operation: "test" });
        expect(reported).toEqual({ error: { name: "Error" }, context: { operation: "test" } });
        configureErrorReporter(undefined);
    });

    test("tracks API, AI, tool, and token counters", () => {
        metrics.request(500, 3);
        metrics.ai(10);
        metrics.tool(true);
        metrics.modelTokens(7, 5);
        const snapshot = metrics.snapshot();
        expect(snapshot.errors).toBeGreaterThan(0);
        expect(snapshot.toolFailures).toBeGreaterThan(0);
        expect(snapshot.modelInputTokens).toBeGreaterThan(0);
    });
});
