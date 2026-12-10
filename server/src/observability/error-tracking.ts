import { logger } from "./logger.js";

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
        return;
    }
    logger.error( { operation: context.operation, requestId: context.requestId, errorName: safeError.name }, "Application error captured" );
}
