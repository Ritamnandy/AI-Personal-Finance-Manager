import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

type TraceContext = {
    traceId: string;
    requestId?: string
};
const traceStorage = new AsyncLocalStorage<TraceContext>();

export const currentTrace = () => traceStorage.getStore();

export async function withTrace<T> ( traceId: string, operation: () => Promise<T> ): Promise<T>
{
    const requestId = currentTrace()?.requestId;
    return traceStorage.run( { traceId, ...( requestId ? { requestId } : {} ) }, operation );
}
export function tracingMiddleware ( req: Request, _res: Response, next: NextFunction )
{
    const traceId = req.requestId ?? randomUUID();
    traceStorage.run( {
        traceId, ...( req.requestId ?
            { requestId: req.requestId } : {} )
    }, next );
}
