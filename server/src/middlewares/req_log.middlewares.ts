

import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { logger } from "../utils/logger.js";


const IGNORED_PATHS = [ "/health" ];
const SLOW_REQUEST_MS = 1000;

const round = ( n: number ) => Math.round( n * 100 ) / 100;

export function requestLogger ( req: Request, res: Response, next: NextFunction )
{
    if ( IGNORED_PATHS.some( ( p ) => req.originalUrl.startsWith( p ) ) )
    {
        return next();
    }

    const start = process.hrtime.bigint();

    // reuse incoming request id (from proxy/gateway) or generate one
    const requestId = ( req.get( "x-request-id" ) as string | undefined ) ?? randomUUID();
    req.requestId = requestId;
    res.setHeader( "x-request-id", requestId );

    const base = {
        requestId,
        method: req.method,
        url: process.env.NODE_ENV === "production" ? req.originalUrl : req.path,
        ip: req.ip,
        userAgent: req.get( "user-agent" ),
    };

    // child logger so every log inside a route carries the requestId
    req.log = logger.child( { requestId } );

    logger.debug( base, "Incoming request" );

    let finished = false;

    res.on( "finish", () =>
    {
        finished = true;
        const durationMs = Number( process.hrtime.bigint() - start ) / 1e6;
        const status = res.statusCode;

        const data = {
            ...base,
            statusCode: status,
            durationMs: round( durationMs ),
            contentLength: res.get( "content-length" ),
            // set by your auth middleware, which runs before 'finish'
            userId: req.user?.id ?? null,
        };

        if ( status >= 500 )
        {
            if ( !res.locals.errorLogged ) logger.error( data, "Request failed" );
        } else if ( status >= 400 )
        {
            if ( !res.locals.errorLogged ) logger.warn( data, "Request rejected" );
        } else if ( durationMs > SLOW_REQUEST_MS )
        {
            logger.warn( data, "Slow request" );
        } else
        {
            logger.info( data, "Request completed" );
        }
    } );

    // client disconnected before the response was sent
    res.on( "close", () =>
    {
        if ( finished ) return;
        const durationMs = Number( process.hrtime.bigint() - start ) / 1e6;
        logger.warn( { ...base, durationMs: round( durationMs ) }, "Request aborted by client" );
    } );

    next();
}
