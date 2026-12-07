import multer from "multer";
import type { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/apiError.js";

const allowedImageTypes = new Set( [ "image/jpeg", "image/png", "image/webp", "image/avif" ] );

export const upload = multer( {
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
    },
    fileFilter: ( _req, file, callback ) =>
    {
        if ( !allowedImageTypes.has( file.mimetype ) )
        {
            callback( ApiError.badRequest( "Profile image must be JPEG, PNG, WebP, or AVIF" ) );
            return;
        }
        callback( null, true );
    },
} );

export const profileImageUpload = ( req: Request, res: Response, next: NextFunction ) =>
{
    upload.single( "profileImage" )( req, res, ( error: unknown ) =>
    {
        if ( error instanceof multer.MulterError )
        {
            if ( error.code === "LIMIT_FILE_SIZE" ) return next( ApiError.payLoadTooLarge( "Profile image must be 5 MB or smaller" ) );
            return next( ApiError.badRequest( "Invalid profile image upload" ) );
        }
        return next( error );
    } );
};