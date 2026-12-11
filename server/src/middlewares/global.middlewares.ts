import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import pg from "pg";
import { ApiError } from "../utils/apiError.js";
import { logger } from "../utils/logger.js";
import { captureError } from "../observability/error-tracking.js";
import { errorDetails } from "../observability/error-details.js";

const { DatabaseError } = pg;

const isProduction = process.env.NODE_ENV === "production";

/** Pull column names out of detail like: Key (email)=(a@b.com) already exists. */
const extractColumns = ( detail?: string ): string | undefined =>
{
    const match = detail?.match( /Key \((.+?)\)=/ );
    return match?.[ 1 ];
};

const errorHandler = (
    err: unknown,
    req: Request,
    res: Response,
    next: NextFunction
) =>
{
    let error: ApiError;

    if ( err instanceof ApiError )
    {
        error = err;
    } else
    {
        let statusCode = 500;
        let message = "Something went wrong";
        let errors: ( object | string )[] = [];
        let isOperational = false;

        if ( err instanceof DatabaseError )
        {
            const columns = err.column || extractColumns( err.detail );

            switch ( err.code )
            {
                // 22P02 invalid_text_representation (bad uuid / integer / enum) -> was CastError
                case "22P02":
                    statusCode = 400;
                    message = "Invalid input format";
                    isOperational = true;
                    break;

                // 22003 numeric_value_out_of_range
                case "22003":
                    statusCode = 400;
                    message = "Numeric value out of range";
                    isOperational = true;
                    break;

                // 22001 string_data_right_truncation
                case "22001":
                    statusCode = 400;
                    message = "Value too long for field";
                    isOperational = true;
                    break;

                // 23505 unique_violation -> was code 11000
                case "23505":
                    statusCode = 409;
                    message = columns
                        ? `Duplicate ${ columns } entered`
                        : "Duplicate value entered";
                    isOperational = true;
                    break;

                // 23503 foreign_key_violation
                case "23503":
                    statusCode = 409;
                    message = "Referenced record does not exist or is still in use";
                    isOperational = true;
                    break;

                // 23502 not_null_violation -> was ValidationError (required)
                case "23502":
                    statusCode = 400;
                    message = err.column
                        ? `${ err.column } is required`
                        : "A required field is missing";
                    isOperational = true;
                    break;

                // 23514 check_violation -> was ValidationError
                case "23514":
                    statusCode = 400;
                    message = err.constraint
                        ? `Check constraint failed: ${ err.constraint }`
                        : "Value failed validation";
                    isOperational = true;
                    break;

                // 40001 serialization_failure / 40P01 deadlock_detected
                case "40001":
                case "40P01":
                    statusCode = 409;
                    message = "Conflict, please retry the request";
                    isOperational = true;
                    break;

                // 57014 query_canceled (statement timeout)
                case "57014":
                    statusCode = 504;
                    message = "Database query timed out";
                    isOperational = true;
                    break;

                // 53300 too_many_connections
                case "53300":
                    statusCode = 503;
                    message = "Service temporarily unavailable";
                    isOperational = true;
                    break;

                // anything else (42P01 undefined_table, 42703 undefined_column, etc.)
                // is a programmer error -> stays 500 / non-operational
                default:
                    break;
            }

            errors = [ message ];
        } else if (
            // connection-level errors from the pg driver (not DatabaseError)
            [ "ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "ECONNRESET" ].includes( ( err as any )?.code )
        )
        {
            statusCode = 503;
            message = "Database unavailable";
            errors = [ message ];
            isOperational = true;
        } else if ( err instanceof jwt.TokenExpiredError )
        {
            // must come before JsonWebTokenError (it's a subclass)
            statusCode = 401;
            message = "Access token expired";
            errors = [ "Unauthorized request, please login again" ];
            isOperational = true;
        } else if ( err instanceof jwt.NotBeforeError )
        {
            statusCode = 401;
            message = "Access token not active yet";
            errors = [ "Unauthorized request, please login again" ];
            isOperational = true;
        } else if ( err instanceof jwt.JsonWebTokenError )
        {
            statusCode = 401;
            message = "Invalid access token";
            errors = [ "Unauthorized request, please login again" ];
            isOperational = true;
        } else if ( err instanceof SyntaxError && "body" in ( err as any ) )
        {
            statusCode = 400;
            message = "Invalid JSON format in request body";
            errors = [ message ];
            isOperational = true;
        } else if ( err instanceof Error )
        {
            statusCode = ( err as any ).statusCode || 500;
            message = err.message || message;
            errors = [ message ];
            isOperational = statusCode < 500;
        }

        error = new ApiError(
            statusCode,
            message,
            errors,
            isOperational,
            isProduction ? undefined : ( err as Error )?.stack
        );
    }

    if ( error.statusCode >= 500 )
    {
        if ( !isProduction ) res.locals.errorLogged = true;
        captureError(err, { operation: `${req.method} ${req.path}`, ...(req.requestId ? { requestId: req.requestId } : {}) });
        if ( isProduction )
        {
            logger.error({ requestId: req.requestId, method: req.method, path: req.path, statusCode: error.statusCode, errorName: err instanceof Error ? err.name : "UnknownError" }, "Request failed");
        }
    } else if ( !isProduction )
    {
        res.locals.errorLogged = true;
        logger.warn(
            { requestId: req.requestId, method: req.method, path: req.path, statusCode: error.statusCode, ...errorDetails(error) },
            "Request rejected",
        );
    }

    const responseError =
        isProduction && !error.isOperational
            ? { success: false, statusCode: error.statusCode, message: "Internal Server Error", errors: [] }
            : error.toJSON();

    res.status( error.statusCode || 500 ).json( responseError );
};

export { errorHandler };
