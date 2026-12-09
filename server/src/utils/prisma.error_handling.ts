import { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "./apiError.js";
import { logger } from "./logger.js";

export const getStatus = ( err: unknown ): number | undefined =>
{
    if ( typeof err !== 'object' || err === null ) return undefined;

    const { statusCode, status } = err as { statusCode?: unknown; status?: unknown };

    for ( const value of [ statusCode, status ] )
    {
        if ( typeof value === 'number' && Number.isInteger( value ) && value >= 100 && value <= 599 )
        {
            return value;
        }
    }
    return undefined;
};

export const isUniqueViolation = ( err: unknown ): err is Prisma.PrismaClientKnownRequestError =>
    err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';


export const isUniqueViolationOn = ( err: unknown, column: string ): boolean =>
{
    if ( !isUniqueViolation( err ) ) return false;

    const target = err.meta?.target;

    // Postgres-এ target সাধারণত array: ['email']
    if ( Array.isArray( target ) ) return target.includes( column );

    // কিছু ক্ষেত্রে constraint নাম string হিসেবে আসে: 'User_email_key'
    if ( typeof target === 'string' ) return target.includes( column );

    return false;
};

export const isConflictError = ( err: unknown ): boolean =>
{
    if ( isUniqueViolation( err ) ) return true;
    if ( err instanceof ApiError ) return getStatus( err ) === 409;
    return false;
};


export function handlePrismaError( error: unknown, context: string, notFoundMsg = 'Resource not found' ): never
{
    // ইতিমধ্যে ApiError হলে আবার wrap করবেন না
    if ( error instanceof ApiError ) throw error;

    if ( error instanceof Prisma.PrismaClientKnownRequestError )
    {
        const logMeta = { context, code: error.code, meta: error.meta };

        switch ( error.code )
        {
            case 'P2002':
                logger.warn( logMeta, 'Unique constraint violation' );
                throw ApiError.conflict( 'A record with these details already exists' );

            case 'P2025':
                logger.warn( logMeta, 'Record not found' );
                throw ApiError.notFound( notFoundMsg );

            case 'P2003':
                logger.warn( logMeta, 'Foreign key constraint failed' );
                throw ApiError.badRequest( 'Related record does not exist' );

            case 'P2034':
                logger.warn( logMeta, 'Transaction conflict' );
                throw ApiError.conflict( 'Conflicting operation, please try again' );

            case 'P1001':
            case 'P1002':
            case 'P1008':
            case 'P1017':
                logger.error( logMeta, 'Database connection problem' );
                throw ApiError.serviceUnavailable( 'Service temporarily unavailable' );

            default:
                logger.error( logMeta, 'Unhandled Prisma error' );
                throw ApiError.internalServerError( 'Database operation failed' );
        }
    }

    if ( error instanceof Prisma.PrismaClientValidationError )
    {
        logger.error( { context, errorName: error.name }, 'Prisma validation error' );
        throw ApiError.badRequest( 'Invalid data provided to database operation' );
    }

    if ( error instanceof Prisma.PrismaClientInitializationError )
    {
        logger.error( { context, errorName: error.name }, 'Prisma initialization error' );
        throw ApiError.serviceUnavailable( 'Service temporarily unavailable' );
    }

    logger.error( { context, errorName: error instanceof Error ? error.name : "UnknownError" }, 'Unexpected database operation error' );
    throw ApiError.internalServerError( 'Database operation failed, please try again later' );
}
