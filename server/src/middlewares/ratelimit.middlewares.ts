

import rateLimit, { ipKeyGenerator } from "express-rate-limit";

import type { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/apiError.js";
import { logger } from "../utils/logger.js";

interface AuthLimiterOptions
{
    windowMs: number;
    max: number;
    label: string;
    skip?: ( req: Request ) => boolean;

}

const createAuthLimiter = ( { windowMs, max, label, skip }: AuthLimiterOptions ) =>
{
    return rateLimit( {
        windowMs,
        max,
        ...( skip && { skip } ),
        keyGenerator: ( req: Request ) =>
        {
            const clientIp = ( req as Request & { clientIp?: string } ).clientIp;
            return ipKeyGenerator( clientIp ?? req.ip ?? "unknown" );

        },
        handler: ( req: Request, res: Response, next: NextFunction ) =>
        {
            const clientIp = ( req as Request & { clientIp?: string } ).clientIp;
            logger.error( { ip: clientIp ?? req.ip ?? "unknown", path: req.path }, `${ label } limit exceeded` );
            return next( ApiError.tooManyRequests( `too many request, please try again later` ) );
        }

    } )
}

const isAuthPath = ( req: Request ) =>
    req.path === "/api/v1/auth" || req.path.startsWith( "/api/v1/auth/" );

const apiLimiter = createAuthLimiter( {
    windowMs: 15 * 60 * 1000,
    max: 300,
    label: "api",
    skip: isAuthPath,
} );

const expenseRouteLimiter = createAuthLimiter( {
    windowMs: 60_000,
    max: 30,
    label: "expenses",
} );

const userRouteLimiter = createAuthLimiter( {
    windowMs: 60_000,
    max: 30,
    label: "users",
} );

const aiRouteLimiter = createAuthLimiter( {
    windowMs: 60_000,
    max: 30,
    label: "ai",
} );

const loginLimiter = createAuthLimiter( {
    windowMs: 30 * 60 * 1000, // 30 minutes
    max: 5,
    label: "login"
} );

const registerLimiter = createAuthLimiter( {
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 5,
    label: "register"
} );

const verifyEmailLimiter = createAuthLimiter( {
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 8,
    label: "verify email"
} );

const resendCodeLimiter = createAuthLimiter( {
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 5,
    label: "resend-verification-code",
} );

const forgotPasswordLimiter = createAuthLimiter( {
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 5,
    label: "forgot-password",
} );

const resetPasswordLimiter = createAuthLimiter( {
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 5,
    label: "reset-password",
} );

const refreshTokenLimiter = createAuthLimiter( {
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 5,
    label: "refresh-token",
} );

const googleAuthLimiter = createAuthLimiter( {
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 5,
    label: "google-auth",
} );

const logoutLimiter = createAuthLimiter( {
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 10,
    label: "logout"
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
    logoutLimiter
}