

import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import { logger } from './logger.js';
import { env } from '../config/env.config.js';



cloudinary.config( {
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET
} );

interface CloudinaryResponse
{
    secure_url: string;
    public_id: string;
}
export const AVATAR_FOLDER = 'avatars';

const uploadImage = async ( imagePath: string ): Promise<CloudinaryResponse | null> =>
{

    try
    {

        const response = await cloudinary.uploader
            .upload( imagePath, {
                folder: AVATAR_FOLDER,
                resource_type: 'image',
                allowed_formats: [ 'jpg', 'png', 'webp' ],
                transformation: [ { width: 512, height: 512, crop: 'fill', gravity: 'face' } ],
            } )
        fs.unlinkSync( imagePath );
        logger.info( { publicId: response.public_id }, "Image uploaded to Cloudinary" );

        return {
            secure_url: response.url,
            public_id: response.public_id
        }

    } catch ( error )
    {
        logger.error( {
            imagePath,
            error: error instanceof Error ? error.message : "Unknown error",
        }, "Cloudinary upload failed", );
        if ( imagePath )
        {
            fs.unlinkSync( imagePath ); //remove file if upload file failed
        }
        throw error instanceof Error ? error : new Error( "Something went wrong during image upload" );
    }
}




const deleteImage = async ( publicId: string ): Promise<void> =>
{
    try
    {
        const result = await cloudinary.uploader.destroy( publicId );

        if ( result.result !== "ok" && result.result !== "not found" )
        {
            throw new Error( `Failed to delete image: ${ result.result }` );
        }

        logger.info( {
            publicId,
        }, "Image deleted from Cloudinary" );
    } catch ( error )
    {
        logger.error( {
            publicId,
            error: error instanceof Error ? error.message : "Unknown error",
        } );

        throw error;
    }
};


export { uploadImage, deleteImage }