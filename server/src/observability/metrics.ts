import type { NextFunction, Request, Response } from "express";
type MetricSnapshot = {
    requests: number;
    errors: number;
    requestDurationMs: number;
    aiRequests: number;
    aiDurationMs: number;
    toolsExecuted: number;
    toolFailures: number;
    modelInputTokens: number;
    modelOutputTokens: number;
};

const totals: MetricSnapshot = {
    requests: 0,
    errors: 0,
    requestDurationMs: 0,
    aiRequests: 0,
    aiDurationMs: 0,
    toolsExecuted: 0,
    toolFailures: 0,
    modelInputTokens: 0,
    modelOutputTokens: 0
};
export const metrics = {
    request ( status: number, durationMs: number )
    {
        totals.requests++;
        totals.requestDurationMs += durationMs;
        if ( status >= 400 ) totals.errors++;
    },
    ai ( durationMs: number )
    {
        totals.aiRequests++;
        totals.aiDurationMs += durationMs;
    },
    tool ( failed = false )
    {
        totals.toolsExecuted++;
        if ( failed ) totals.toolFailures++;
    },
    modelTokens ( input: number, output: number )
    {
        totals.modelInputTokens += input;
        totals.modelOutputTokens += output;
    },
    snapshot (): Readonly<MetricSnapshot>
    {
        return { ...totals };
    },
};
export function metricsMiddleware ( _req: Request, res: Response, next: NextFunction )
{
    const start = process.hrtime.bigint();
    res.once( "finish", () => metrics.request( res.statusCode, Number( process.hrtime.bigint() - start ) / 1e6 ) );
    next();
}
