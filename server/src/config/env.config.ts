import "dotenv/config";
import { z } from "zod";
import { logger } from "../utils/logger.js";

const envSchema = z.object( {
    // Application
    NODE_ENV: z
        .enum( [ "development", "production", "test" ] )
        .default( "development" ),

    PORT: z.coerce
        .number()
        .int()
        .min( 1 )
        .max( 65535 )
        .default( 3000 ),

    // PostgreSQL
    DATABASE_URL: z
        .string()
        .min( 1, "DATABASE_URL is required" )
        .refine( ( value ) =>
        {
            try
            {
                const url = new URL( value );
                return (
                    url.protocol === "postgres:" ||
                    url.protocol === "postgresql:"
                );
            } catch
            {
                return false;
            }
        }, "Invalid PostgreSQL connection URL" ),

    DB_POOL_MAX: z.coerce
        .number()
        .int()
        .min( 1 )
        .max( 100 )
        .default( 10 ),

    DB_CONNECTION_TIMEOUT_MS: z.coerce
        .number()
        .int()
        .positive()
        .default( 5000 ),

    DB_IDLE_TIMEOUT_MS: z.coerce
        .number()
        .int()
        .positive()
        .default( 10000 ),

    // Google OAuth
    GOOGLE_CLIENT_ID: z.string().min( 1, "GOOGLE_CLIENT_ID is required" ),

    // JWT Authentication
    JWT_ACCESS_SECRET: z
        .string()
        .min( 32, "JWT_ACCESS_SECRET must be at least 32 characters" ),

    JWT_EXPIRES_IN: z
        .string()
        .regex( /^\d+[smhd]$/, "Invalid JWT access token expiration format" )
        .default( "30m" ),

    JWT_REFRESH_SECRET: z
        .string()
        .min( 32, "JWT_REFRESH_SECRET must be at least 32 characters" ),

    REFRESH_TOKEN_EXPIRES_IN: z
        .string()
        .regex( /^\d+[smhd]$/, "Invalid refresh token expiration format" )
        .default( "60d" ),
    AI_API_KEY: z.string().min( 1, "AI_API_KEY is required" ),
    AI_MODEL: z.string().min( 1, "AI_MODEL is required" ),
    AI_BASE_URL: z.string().min( 1, "AI_BASE_URL is required" ),
    OTP_HMAC_SECRET: z.string()
        .min( 32, "OTP_HMAC_SECRET must be at least 32 characters" ),
    // Redis
    REDIS_URL: z
        .string()
        .min( 1, "REDIS_URL is required" )
        .refine( ( value ) =>
        {
            try
            {
                const url = new URL( value );
                return (
                    url.protocol === "redis:" ||
                    url.protocol === "rediss:"
                );
            } catch
            {
                return false;
            }
        }, "Invalid Redis connection URL" ),

    // Email
    MAIL_USER: z.string().email( "Invalid MAIL_USER email" ),

    MAIL_PASSWORD: z.string().min( 1, "MAIL_PASSWORD is required" ),
    MAIL_HOST: z.string().min( 1, "MAIL_HOST is required" ),
    MAIL_PORT: z.coerce.number().int().min( 1 ).max( 65535 ).default( 587 ),
    MY_EMAIL: z.string().email( "Invalid MY_EMAIL email" ),
    // Cloudinary
    CLOUDINARY_CLOUD_NAME: z
        .string()
        .min( 1, "CLOUDINARY_CLOUD_NAME is required" ),

    CLOUDINARY_API_KEY: z
        .string()
        .min( 1, "CLOUDINARY_API_KEY is required" ),

    CLOUDINARY_API_SECRET: z
        .string()
        .min( 1, "CLOUDINARY_API_SECRET is required" ),
} );

const parsedEnv = envSchema.safeParse( process.env );

if ( !parsedEnv.success )
{
    logger.error(
        parsedEnv.error.flatten().fieldErrors,
        "Invalid environment configuration:",

    );

    process.exit( 1 );
}

export const env = parsedEnv.data;
