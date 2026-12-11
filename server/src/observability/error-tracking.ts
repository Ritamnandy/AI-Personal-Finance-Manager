import { logger } from "./logger.js";
import { errorDetails } from "./error-details.js";

export type ErrorReporter = (
    error: { name: string },
    context: { operation: string; requestId?: string }
) => void;

let reporter: ErrorReporter | undefined;

export function configureErrorReporter ( next?: ErrorReporter ) { reporter = next; }

export function captureError (
    error: unknown,
    context: { operation: string; requestId?: string }
)
{
    const safeError = error instanceof Error ? error : new Error( "Unknown error" );
    if ( reporter )
    {
        try { reporter( { name: safeError.name }, context ); }
        catch { logger.error( { operation: context.operation, errorName: "ReporterFailure" }, "Error reporter failed" ); }
    }

    // Keep errors visible in the development terminal even when an external
    // reporter is configured. Production output remains name-only.
    if ( process.env.NODE_ENV !== "production" || !reporter )
    {
        const details = process.env.NODE_ENV === "production"
            ? { errorName: safeError.name }
            : errorDetails( error, true );
        logger.error(
            { operation: context.operation, requestId: context.requestId, ...details },
            "Application error captured"
        );
    }
}
