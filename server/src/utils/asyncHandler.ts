
import type { Request, Response, NextFunction } from "express";
import type { Handler } from "../types/handler.types.js";


const asyncHandler = ( fn: Handler ) =>
{
    return ( req: Request, res: Response, next: NextFunction ) =>
    {
        Promise.resolve( fn( req, res, next ) ).catch( next );
    };
}

export { asyncHandler }