import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { authRepository } from "../repositories/auth.repository.js";
import { logger } from "../utils/logger.js";
import { env } from "../config/env.config.js";

const MAX_TOKEN_LENGTH = 4096;
const BEARER_PATTERN = /^Bearer\s+(\S+)$/i; // scheme case-insensitive, 

type AuthFailureCode = "TOKEN_MISSING" | "TOKEN_EXPIRED" | "TOKEN_INVALID" | "SESSION_INVALID";

const extractBearerToken = ( req: Request ): string | undefined =>
{
    const header = req.header( "Authorization" );
    if ( !header ) return undefined;

    const token = BEARER_PATTERN.exec( header.trim() )?.[ 1 ];
    return token && token.length <= MAX_TOKEN_LENGTH ? token : undefined;
};

/** every auth failure response follows the same pattern */
const reject = ( res: Response, code: AuthFailureCode ): ApiError =>
{
    res.setHeader( "WWW-Authenticate", 'Bearer realm="api"' );
    return ApiError.unauthorized( "Unauthorized request", [ code ] );
};

export const verifyJwt = asyncHandler( async ( req: Request, res: Response, next: NextFunction ) =>
{
    const token = extractBearerToken( req );
    if ( !token ) throw reject( res, "TOKEN_MISSING" );

    // step 1: verify token only. Any failure here is 401, not 500/503
    let payload: string | jwt.JwtPayload;
    try
    {
        payload = jwt.verify( token, env.JWT_ACCESS_SECRET, {
            algorithms: [ "HS256" ],
            clockTolerance: 5,
        } );
    }
    catch ( error )
    {
        // Token expired or not before error
        if ( error instanceof jwt.TokenExpiredError )
        {
            throw reject( res, "TOKEN_EXPIRED" ); // স্বাভাবিক ঘটনা: লগ নয়
        }
        if ( error instanceof jwt.JsonWebTokenError )
        {
            logger.warn( { reason: error.name, ip: req.ip }, "Invalid access token" );
            throw reject( res, "TOKEN_INVALID" );
        }
        throw error; // unexpected error: global handler 500 will catch it
    }

    // step 2: validate payload structure (no casting)
    if (
        typeof payload !== "object" ||
        payload.type !== "access" || // old tokens don't have type field, this is expected
        typeof payload.id !== "string"
    )
    {
        throw reject( res, "TOKEN_INVALID" );
    }

    // step 3: DB check. If error, it will be 401, not 500/503
    const user = await authRepository.getAuthUserById( payload.id );

    // !refreshTokens means user has logged out or password has been reset
    if ( !user || !user.isVerified || !user.refreshTokens )
    {
        throw reject( res, "SESSION_INVALID" );
    }

    req.user = { id: user.id, email: user.email }; // email from DB, not from token
    // console.log( "User:", req.user );

    next();
} );