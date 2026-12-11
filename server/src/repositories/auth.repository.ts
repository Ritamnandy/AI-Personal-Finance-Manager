
import { PrismaClientKnownRequestError, PrismaClientValidationError } from "@prisma/client/runtime/client";
import { ApiError } from "../utils/apiError.js";
import { logger } from "../utils/logger.js";
import type { IAuthRepository } from "../interfaces/auth.repository.interface.js";

import type { RegisterInput } from "../validators/auth.validate.js";
import { prisma } from "../config/prisma.config.js";
import type { GoogleOauthBody } from "../types/google_oauth_body.types.js";
import type { UserModel } from "../../generated/prisma/models/User.js";
import { handlePrismaError } from "../utils/prisma.error_handling.js";


class AuthRepository implements IAuthRepository
{

    async createUser ( user: RegisterInput ): Promise<UserModel | null>
    {
        try
        {
            return await prisma.user.create( {
                data: {
                    email: user.email.trim(),
                    fullName: user.fullName.trim(),
                    password: user.password.trim(),
                    status: 'ACTIVE',
                    isVerified: true
                },

            } );
        }
        catch ( error )
        {
            handlePrismaError( error, 'createUser' );
        }
    }
    async getAuthUserById ( id: string )
    {
        try
        {
            return await prisma.user.findUnique( {
                where: { id },
                select: { id: true, email: true, isVerified: true, refreshTokens: true },
            } );
        }
        catch ( error )
        {
            handlePrismaError( error, 'getAuthUserById' );
        }
    }

    async getUserById ( id: string )
    {
        try
        {
            return await prisma.user.findUnique( {
                where: {
                    id: id,
                },
            } )
        }
        catch ( error )
        {
            handlePrismaError( error, 'findUserById' );
        }
    }

    async getUserByEmail ( email: string )
    {
        try
        {
            return await prisma.user.findUnique( {
                where: {
                    email: email,
                },
            } )
        }
        catch ( error )
        {
            handlePrismaError( error, 'findUserById' );
        }
    }

    async logout ( userId: string )
    {
        try
        {
            const response = await prisma.user.update( {
                where: {
                    id: userId,
                },
                data: {
                    status: 'LOGGED_OUT',
                    refreshToken: null,
                },
            } )
            return response ? true : false;
        }
        catch ( error )
        {
            handlePrismaError( error, 'logout' );
        }
    }

    async resetPasswordAndRevokeSessions ( userId: string, passwordHash: string ): Promise<boolean>
    {
        try
        {
            await prisma.user.update( {
                where: { id: userId },
                data: { password: passwordHash, refreshTokens: null },
            } );
            return true;
        }
        catch ( error )
        {
            handlePrismaError( error, 'resetPasswordAndRevokeSessions' );
        }
    }

    async linkWithGoogle ( userId: string, googleId: string )
    {
        try
        {
            return await prisma.$transaction( async ( tx ) =>
            {
                const current = await tx.user.findUnique( {
                    where: { id: userId },
                    select: { isVerified: true },
                } );
                if ( !current ) return null;

                // googleId either null or the same as the one being linked
                const { count } = await tx.user.updateMany( {
                    where: { id: userId, OR: [ { googleId: null }, { googleId } ] },
                    data: {
                        googleId,
                        isVerified: true,
                        // If the account was unverified, clear the password and refresh tokens
                        ...( current.isVerified ? {} : { password: null, refreshTokens: null } ),
                    },
                } );
                if ( count !== 1 ) return null;

                return tx.user.findUnique( { where: { id: userId } } );
            } );
        }
        catch ( error )
        {
            handlePrismaError( error, 'linkWithGoogle' );
        }
    }

    async loginWithGoogle ( data: GoogleOauthBody )
    {
        try
        {
            return await prisma.user.create( {
                data: {
                    googleId: data.googleId,
                    email: data.email,
                    fullName: data.name,
                    profileImage: data.profileImage,
                    isVerified: data.isEmailVerified,
                    password: null,
                }
            } )

        }
        catch ( error )
        {
            handlePrismaError( error, 'googleLogin' );
        }
    }

    async getUserByGoogleId ( googleId: string )
    {
        try
        {
            return await prisma.user.findUnique( {
                where: {
                    googleId
                }
            } )
        } catch ( error )
        {
            handlePrismaError( error, 'findUserByGoogleId' );
        }
    }

    async setRefreshToken ( userId: string, refreshToken: string )
    {
        try
        {
            const response = await prisma.user.update( {
                where: {
                    id: userId
                },
                data: {
                    refreshTokens: refreshToken
                }
            } )
            return response ? true : false;
        } catch ( error )
        {
            handlePrismaError( error, 'setRefreshToken' );
        }
    }

    async rotateRefreshToken ( userId: string, oldHash: string, newHash: string ): Promise<boolean>
    {
        const { count } = await prisma.user.updateMany( {
            where: { id: userId, refreshTokens: oldHash },
            data: { refreshTokens: newHash },
        } );
        return count === 1;
    }


}

export const authRepository = new AuthRepository();