import { createHash } from "node:crypto";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { RedisStore, type RedisReply } from "rate-limit-redis";
import type { Request, RequestHandler } from "express";
import { redis } from "../config/redis.config.js";
import { ApiError } from "../utils/apiError.js";
import { logger } from "../utils/logger.js";

const minutes = ( n: number ) => n * 60_000;
const hours = ( n: number ) => n * 3_600_000;
type RateLimitInfo = {
    limit: number;
    used: number;
    remaining: number;
    resetTime?: Date;
};

/** express-rate-limit adds this property at runtime */
const getRateLimitInfo = ( req: Request ): RateLimitInfo | undefined =>
    ( req as Request & { rateLimit?: RateLimitInfo } ).rateLimit;
// ---------- Key generators ----------


const getClientIp = ( req: Request ): string =>
    ( req as Request & { clientIp?: string } ).clientIp ?? req.ip ?? "unknown";

type KeyFn = ( req: Request ) => string;

const ipKey: KeyFn = ( req ) => `ip:${ ipKeyGenerator( getClientIp( req ) ) }`;


const userOrIpKey: KeyFn = ( req ) =>
{
    const userId = ( req as Request & { user?: { id?: string } } ).user?.id;
    return userId ? `user:${ userId }` : ipKey( req );
};

/** body-র email দিয়ে key (hash করা, যাতে Redis-এ কাঁচা email না থাকে) */
const emailKey: KeyFn = ( req ) =>
{
    const raw = ( req.body as { email?: unknown } | undefined )?.email;
    if ( typeof raw !== "string" || raw.length === 0 ) return ipKey( req );
    const email = raw.trim().toLowerCase().slice( 0, 254 );
    return `email:${ createHash( "sha256" ).update( email ).digest( "hex" ) }`;
};

// ---------- Factory ----------

interface LimiterOptions
{
    label: string;
    windowMs: number;
    limit: number;
    key?: KeyFn;
    skip?: ( req: Request ) => boolean;
    countFailedOnly?: boolean;
}

const createLimiter = ( {
    label,
    windowMs,
    limit,
    key = ipKey,
    skip,
    countFailedOnly = false,
}: LimiterOptions ): RequestHandler =>
    rateLimit( {
        windowMs,
        limit,
        standardHeaders: "draft-7", // RateLimit ও Retry-After হেডার পাঠায়
        legacyHeaders: false,
        passOnStoreError: true, // Redis বন্ধ থাকলে অ্যাপ আটকাবে না (error লগ হয়)
        skipSuccessfulRequests: countFailedOnly,
        skip: ( req ) => req.method === "OPTIONS" || ( skip?.( req ) ?? false ),
        keyGenerator: key,
        // প্রতিটি limiter-এর নিজস্ব store ও prefix দরকার
        store: new RedisStore( {
            prefix: `rl:${ label }:`,
            sendCommand: ( command: string, ...args: string[] ) =>
                redis.call( command, ...args ) as Promise<RedisReply>,
        } ),
        handler: ( req, _res, next ) =>
        {
            const info = getRateLimitInfo( req );
            const retryAfter = info?.resetTime
                ? Math.max( 1, Math.ceil( ( info.resetTime.getTime() - Date.now() ) / 1000 ) )
                : undefined;

            // প্রথম বাধার সময় একবারই লগ, আক্রমণে লগ ভরবে না
            if ( !info || info.used === info.limit + 1 )
            {
                logger.warn( { label, ip: getClientIp( req ), path: req.path }, "Rate limit exceeded" );
            }

            next( ApiError.tooManyRequests(
                retryAfter
                    ? `Too many requests, please try again in ${ retryAfter } seconds`
                    : "Too many requests, please try again later",
            ) );
        },
    } );

// ---------- General ----------

const AUTH_PREFIX = "/api/v1/auth";
const HEALTH_PATHS = new Set( [ "/health", "/api/v1/health" ] ); 
const isAuthPath = ( req: Request ): boolean =>
{
    const path = req.originalUrl.split( "?" )[ 0 ];
    return path === AUTH_PREFIX || path!.startsWith( `${ AUTH_PREFIX }/` );
};

const isHealthPath = ( req: Request ): boolean =>
    HEALTH_PATHS.has( req.originalUrl.split( "?" )[ 0 ]! );

const apiLimiter = createLimiter( {
    label: "api",
    windowMs: minutes( 15 ),
    limit: 300,
    skip: ( req ) => isAuthPath( req ) || isHealthPath( req ),
} );

// 
const expenseRouteLimiter = createLimiter( { label: "expenses", windowMs: minutes( 1 ), limit: 60, key: userOrIpKey } );
const userRouteLimiter = createLimiter( { label: "users", windowMs: minutes( 1 ), limit: 60, key: userOrIpKey } );
const aiRouteLimiter = createLimiter( { label: "ai", windowMs: minutes( 1 ), limit: 10, key: userOrIpKey } );

// ---------- Auth ----------

// two-tier: first IP, then account. Both count only failed attempts
const loginLimiter: RequestHandler[] = [
    createLimiter( { label: "login-ip", windowMs: minutes( 15 ), limit: 20, countFailedOnly: true } ),
    createLimiter( { label: "login-account", windowMs: minutes( 15 ), limit: 5, key: emailKey, countFailedOnly: true } ),
];

const registerLimiter = createLimiter( {
    label: "register",
    windowMs: minutes( 10 ),
    limit: 10
} );
const verifyEmailLimiter = createLimiter( {
    label: "verify-email",
    windowMs: minutes( 10 ),
    limit: 20
} );
const resendCodeLimiter = createLimiter( {
    label: "resend-code",
    windowMs: minutes( 10 ),
    limit: 10
} );
const forgotPasswordLimiter = createLimiter( {
    label: "forgot-password",
    windowMs: minutes( 10 ),
    limit: 10
} );
const resetPasswordLimiter = createLimiter( {
    label: "reset-password",
    windowMs: minutes( 10 ),
    limit: 10
} );
const refreshTokenLimiter = createLimiter( {
    label: "refresh-token",
    windowMs: minutes( 10 ),
    limit: 30
} );
const googleAuthLimiter = createLimiter( {
    label: "google-auth",
    windowMs: minutes( 10 ),
    limit: 20
} );
const logoutLimiter = createLimiter( {
    label: "logout",
    windowMs: minutes( 10 ),
    limit: 20
} );

export
{
    apiLimiter,
    expenseRouteLimiter,
    userRouteLimiter,
    aiRouteLimiter,
    loginLimiter, 
    registerLimiter,
    verifyEmailLimiter,
    resendCodeLimiter,
    forgotPasswordLimiter,
    resetPasswordLimiter,
    refreshTokenLimiter,
    googleAuthLimiter,
    logoutLimiter,
};