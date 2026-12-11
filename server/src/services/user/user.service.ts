
import { randomUUID } from "node:crypto";
import { extname, join } from "node:path";
import { tmpdir } from "node:os";
import { unlink, writeFile } from "node:fs/promises";
import type { ICacheRepository } from "../../interfaces/cache.repository.interface.js";
import type { IUserProfileRepository, PublicUser } from "../../interfaces/user.repository.interface.js";
import type { UpdateProfileInput } from "../../validators/user.validate.js";
import { userProfileCacheKey, PROFILE_DATA_EXPIRY } from "../../utils/redis.key.js";
import { logger } from "../../utils/logger.js";
import { ApiError } from "../../utils/apiError.js";
import { AVATAR_FOLDER, deleteImage, uploadImage } from "../../utils/image.upload.js";
import { fileTypeFromBuffer } from 'file-type';
import { userRepository } from "../../repositories/user.repository.js";
import { cacheRepository } from "../../repositories/cache.repository.js";

type ProfileImageFile = { buffer: Buffer; originalname: string };

const ALLOWED_IMAGE_TYPES = new Map( [
    [ 'image/jpeg', '.jpg' ],
    [ 'image/png', '.png' ],
    [ 'image/webp', '.webp' ],
] );
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;


export class UserService
{

    constructor (
        private readonly repository: IUserProfileRepository,
        private readonly cache: ICacheRepository,
    ) { }

    private async clearCachedProfile ( userId: string ): Promise<void>
    {
        try
        {
            await this.cache.delete( userProfileCacheKey( userId ) );
        } catch ( error )
        {
            // The cache is an optimization; the database remains authoritative.
            logger.warn( { userId, error }, "Could not invalidate user profile cache" );
        }
    }

    async getCurrentUser ( userId: string ): Promise<PublicUser>
    {
        const key = userProfileCacheKey( userId );
        try
        {
            const cached = await this.cache.get( key );
            if ( cached )
            {
                try
                {
                    return JSON.parse( cached ) as PublicUser;
                } catch
                {
                    await this.cache.delete( key );
                    logger.warn( { userId }, "Discarded invalid cached user profile" );
                }
            }
        } catch ( error )
        {
            logger.warn( { userId, error }, "User profile cache unavailable; reading from database" );
        }

        const user = await this.repository.getProfile( userId );
        if ( !user ) throw ApiError.notFound( "User not found" );

        try
        {
            await this.cache.set( key, JSON.stringify( user ), PROFILE_DATA_EXPIRY );
        } catch ( error )
        {
            logger.warn( { userId, error }, "Could not cache user profile" );
        }
        return user;
    }

    private async detectImageExtension ( file: ProfileImageFile ): Promise<string>
    {
        if ( file.buffer.length === 0 || file.buffer.length > MAX_AVATAR_BYTES )
        {
            throw ApiError.badRequest( 'Image must be smaller than 5 MB' );
        }
        const detected = await fileTypeFromBuffer( file.buffer );
        const extension = detected ? ALLOWED_IMAGE_TYPES.get( detected.mime ) : undefined;
        if ( !extension )
        {
            throw ApiError.badRequest( 'Only JPEG, PNG or WebP images are allowed' );
        }
        return extension;
    }

    async updateProfile ( userId: string, input: UpdateProfileInput ): Promise<PublicUser>
    {
        const user = await this.repository.updateProfile( userId, input );
        if ( !user ) throw ApiError.notFound( "User not found" );
        await this.clearCachedProfile( userId );
        return user;
    }

    async deleteAccount ( userId: string ): Promise<void>
    {
        const user = await this.repository.deleteUser( userId );
        if ( !user ) throw ApiError.notFound( "User not found" );

        await this.clearCachedProfile( userId );
        if ( user.avatarPublicId?.startsWith( `${ AVATAR_FOLDER }/` ) )
        {
            void this.deleteImageSafely( user.avatarPublicId, userId, "profile image after account deletion" );
        }
    }

    /** কখনো throw করে না: মুছতে না পারলে শুধু লগ */
    private async deleteImageSafely ( publicId: string, userId: string, what: string ): Promise<void>
    {
        try
        {
            await deleteImage( publicId );
        }
        catch ( err )
        {
            // publicId লগে থাকায় পরে হাতে বা cleanup job দিয়ে মোছা যাবে
            logger.warn( { userId, publicId, err }, `Could not delete ${ what }` );
        }
    }

    async uploadProfileImage ( userId: string, file: ProfileImageFile ): Promise<PublicUser>
    {
        const extension = await this.detectImageExtension( file );
        const imagePath = join( tmpdir(), `avatar-${ randomUUID() }${ extension }` );

        let uploaded: Awaited<ReturnType<typeof uploadImage>>;
        try
        {
            await writeFile( imagePath, file.buffer, { flag: "wx" } );
            uploaded = await uploadImage( imagePath );
            if ( !uploaded ) throw new Error( "Cloudinary did not return an uploaded image" );
        }
        catch ( err )
        {
            logger.error( { userId, err }, "Profile image upload failed" );
            throw ApiError.internalServerError( "Could not upload profile image" );
        }
        finally
        {
            await unlink( imagePath ).catch( () => { } );
        }

        // ধাপ ১: DB আপডেট। ব্যর্থ হলে শুধু নতুন ছবি মুছুন
        let result: Awaited<ReturnType<typeof this.repository.updateProfileImage>>;
        try
        {
            result = await this.repository.updateProfileImage( userId, uploaded.secure_url, uploaded.public_id );
            if ( !result ) throw ApiError.notFound( "User not found" );
        }
        catch ( error )
        {
            await this.deleteImageSafely( uploaded.public_id, userId, 'new image after profile update failed' );
            throw error;
        }

        // ধাপ ২: DB এখন নতুন ছবির দিকে ইশারা করছে। এখান থেকে নতুন ছবি আর মুছবেন না
        const { user, previousPublicId } = result;

        if (
            previousPublicId &&
            previousPublicId !== uploaded.public_id &&
            previousPublicId.startsWith( `${ AVATAR_FOLDER }/` )
        )
        {
            // response-
            void this.deleteImageSafely( previousPublicId, userId, 'previous profile image' );
        }


        await this.clearCachedProfile( userId ).catch( ( err ) =>
            logger.warn( { userId, err }, 'Could not clear cached profile' )
        );

        return user;
    }
}


export const userService = new UserService( userRepository, cacheRepository );
