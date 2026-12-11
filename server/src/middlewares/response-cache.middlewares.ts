import type { Request, Response, NextFunction } from "express";
import { cacheRepository } from "../repositories/cache.repository.js";
import { logger } from "../utils/logger.js";

const CACHE_TTL_SECONDS = 3 * 60;
const cacheKey = ( userId: string, tag: string, url: string ) =>
    `api-cache:${ userId }:${ tag }:${ encodeURIComponent( url ) }`;

export async function invalidateResponseCacheForUser ( userId: string, ...tags: string[] )
{
    try { for ( const tag of tags ) await cacheRepository.deleteByPattern?.( "api-cache:" + userId + ":" + tag + ":*" ); }
    catch ( error ) { logger.warn( { error }, "Redis cache invalidation failed" ); }
}

export function cacheResponse ( tag: string )
{
    return async ( req: Request, res: Response, next: NextFunction ) =>
    {
        const userId = req.user?.id;
        if ( !userId ) return next();
        const key = cacheKey( userId, tag, req.originalUrl );
        try
        {
            const cached = await cacheRepository.get( key );
            if ( cached )
            {
                res.setHeader( "X-Cache", "HIT" );
                return res.status( 200 ).json( JSON.parse( cached ) );
            }
        }
        catch ( error ) { logger.warn( { error }, "Redis cache read failed" ); }

        const originalJson = res.json.bind( res );
        res.json = ( body: any ) =>
        {
            if ( res.statusCode >= 200 && res.statusCode < 300 )
            {
                void cacheRepository.set( key, JSON.stringify( body ), CACHE_TTL_SECONDS )
                    .catch( error => logger.warn( { error }, "Redis cache write failed" ) );
                res.setHeader( "X-Cache", "MISS" );
            }
            return originalJson( body );
        };
        next();
    };
}

export function invalidateResponseCache ( ...tags: string[] )
{
    return ( req: Request, res: Response, next: NextFunction ) =>
    {
        const userId = req.user?.id;
        if ( !userId ) return next();
        const originalJson = res.json.bind( res );
        res.json = ( body: any ) =>
        {
            const send = () => originalJson( body );
            if ( res.statusCode < 200 || res.statusCode >= 300 ) return send();
            void ( async () =>
            {
                try { for ( const tag of tags ) await cacheRepository.deleteByPattern?.( `api-cache:${ userId }:${ tag }:*` ); }
                catch ( error ) { logger.warn( { error }, "Redis cache invalidation failed" ); }
                send();
            } )();
            return res;
        };
        next();
    };
}
