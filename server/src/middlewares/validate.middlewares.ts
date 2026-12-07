
import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { ApiError } from "../utils/apiError.js";

type ValidationTarget = "body" | "params" | "query";

export interface FieldError
{
    field: string;
    message: string;
}

/**
 * Formats Zod validation errors into a consistent structure.
 */
export const formatZodError = (
    error: z.ZodError,
    fallbackField = "body"
): FieldError[] =>
{
    return error.issues.flatMap( ( issue ): FieldError[] =>
    {

        // Unknown fields sent by the client
        if ( issue.code === "unrecognized_keys" )
        {
            const keys = ( issue as unknown as { keys: string[] } ).keys;

            return keys.map( ( key ) => ( {
                field: key,
                message: `Unknown field "${ key }" is not allowed`,
            } ) );
        }

        return [
            {
                field: issue.path.join( "." ) || fallbackField,
                message: issue.message,
            },
        ];
    } );
};

/**
 * Express validation middleware.
 */
export const validate = <T extends z.ZodType> (
    schema: T,
    target: ValidationTarget = "body"
) =>
{
    return (
        req: Request,
        res: Response,
        next: NextFunction
    ) =>
    {

        // Body must be a JSON object
        if (
            target === "body" &&
            (
                typeof req.body !== "object" ||
                req.body === null ||
                Array.isArray( req.body )
            )
        )
        {
            return next(
                ApiError.badRequest(
                    "Request body must be a JSON object"
                )
            );
        }

        const result = schema.safeParse( req[ target ] );

        if ( !result.success )
        {
            const errors = formatZodError( result.error, target );

            return next(
                ApiError.unprocessableEntity(
                    "Validation error",
                    errors
                )
            );
        }

        // Store validated query data in res.locals
        if ( target === "query" )
        {
            res.locals.validatedQuery = result.data;
        }

        // Replace body with validated and transformed data
        if ( target === "body" )
        {
            req.body = result.data;
        } else if ( target === "query" )
        {
            res.locals.validatedQuery = result.data;
        } else
        {
            res.locals.validatedParams = result.data;
        }

        return next();
    };
};
