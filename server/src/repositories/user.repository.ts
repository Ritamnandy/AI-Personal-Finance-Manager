import { PrismaClientKnownRequestError } from "@prisma/client/runtime/client";
import { prisma } from "../config/prisma.config.js";
import type { IUserProfileRepository, PublicUser } from "../interfaces/user.repository.interface.js";

import { ApiError } from "../utils/apiError.js";
import { logger } from "../utils/logger.js";
import type { UpdateProfileInput } from "../validators/auth.validate.js";
import { handlePrismaError } from "../utils/prisma.error_handling.js";

const publicUserSelect = {
    id: true,
    fullName: true,
    email: true,
    profileImage: true,
    isVerified: true,
    createdAt: true,
    updatedAt: true,
} as const;

class UserRepository implements IUserProfileRepository
{
   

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


    async updateProfileImage ( userId: string, profileImage: string ): Promise<PublicUser | null>
    {
        try
        {
            return await prisma.user.update( {
                where: { id: userId },
                data: { avatar: profileImage },
                select: publicUserSelect,
            } );
        } catch ( error )
        {
            handlePrismaError( error, "updateProfileImage" );
        }
    }
}

export const userRepository = new UserRepository();