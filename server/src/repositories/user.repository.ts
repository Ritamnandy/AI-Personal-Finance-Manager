import { PrismaClientKnownRequestError } from "@prisma/client/runtime/client";
import { prisma } from "../config/prisma.config.js";
import type { IUserProfileRepository, PublicUser } from "../interfaces/user.repository.interface.js";

import { ApiError } from "../utils/apiError.js";
import { logger } from "../utils/logger.js";
import type { UpdateProfileInput } from "../validators/user.validate.js";
import { handlePrismaError } from "../utils/prisma.error_handling.js";

const publicUserSelect = {
    id: true,
    fullName: true,
    email: true,
    avatar: true,
    isVerified: true,
    createdAt: true,
    updatedAt: true,
} as const;

class UserRepository implements IUserProfileRepository
{

    async deleteUser ( userId: string ): Promise<{ avatarPublicId: string | null } | null>
    {
        try
        {
            return await prisma.$transaction( async ( tx ) =>
            {
                const user = await tx.user.findUnique( {
                    where: { id: userId },
                    select: { avatarPublicId: true },
                } );
                if ( !user ) return null;

                await tx.user.delete( { where: { id: userId } } );
                return user;
            } );
        } catch ( error )
        {
            handlePrismaError( error, "deleteUser" );
        }
    }


    async getProfile ( userId: string ): Promise<PublicUser | null>
    {
        try
        {
            return await prisma.user.findUnique( { where: { id: userId }, select: publicUserSelect } );
        } catch ( error )
        {
            handlePrismaError( error, "getProfile" );
        }
    }


    async updateProfile (
        userId: string,
        input: UpdateProfileInput
    ): Promise<PublicUser>
    {
        try
        {
            return await prisma.user.update( {
                where: { id: userId },
                data: {
                    ...( input.fullName !== undefined && {
                        fullName: input.fullName,
                    } ),
                },
                select: publicUserSelect,
            } );
        } catch ( error )
        {
            handlePrismaError( error, "updateProfile" );
            throw error;
        }
    }


    async updateProfileImage (
        userId: string,
        imageUrl: string,
        publicId: string,
    ): Promise<{ user: PublicUser; previousPublicId: string | null } | null>
    {
        try
        {
            return await prisma.$transaction( async ( tx ) =>
            {

                const rows = await tx.$queryRaw<{ avatarPublicId: string | null }[]>`
                SELECT "avatar_public_id" FROM "users" WHERE id = ${ userId } FOR UPDATE
            `;
                if ( rows.length === 0 ) return null;

                const user = await tx.user.update( {
                    where: { id: userId },
                    data: { avatar: imageUrl, avatarPublicId: publicId },
                    select: publicUserSelect, // just the fields you need
                } );

                return { user, previousPublicId: rows[ 0 ]!.avatarPublicId };
            } );
        }
        catch ( error )
        {
            handlePrismaError( error, 'updateProfileImage' );
        }
    }
}

export const userRepository = new UserRepository();
