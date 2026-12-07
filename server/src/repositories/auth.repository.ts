
import { PrismaClientKnownRequestError, PrismaClientValidationError } from "@prisma/client/runtime/client";
import { ApiError } from "../utils/apiError.js";
import { logger } from "../utils/logger.js";
import type { IAuthRepository } from "../interfaces/auth.repository.interface.js";

import type { RegisterInput } from "../validators/auth.validate.js";
import { prisma } from "../config/prisma.config.js";
import type { GoogleOauthBody } from "../types/google_oauth_body.types.js";
import type { UserModel } from "../../generated/prisma/models/User.js";


class AuthRepository implements IAuthRepository
{
    private handleError ( error: unknown, context: string, notFoundMsg: string = "Resource not found" ): never
    {
        if ( error instanceof PrismaClientKnownRequestError )
        {
            switch ( error.code )
            {
                case 'p2002':
                    logger.warn( `[${ context }] Unique constraint violation: ${ JSON.stringify( error.meta?.target ) }`, )
                    throw ApiError.conflict( 'A record with these details already exists' );
                case 'p2025':
                    logger.warn( `[${ context }] Record not found` );
                    throw ApiError.notFound( notFoundMsg );

                default:
                    logger.error(
                        `[${ context }] Prisma error ${ error.code }: ${ error.message }`,
                    );
                    throw ApiError.internalServerError( 'Database operation failed' );
            }
        }
        if ( error instanceof PrismaClientValidationError )
        {
            logger.error(
                `[${ context }] Prisma validation error: ${ error.message }`,
            );
            throw ApiError.badRequest( 'Invalid data provided to database operation' );
        }
        logger.error(
            ( error as Error )?.stack,
            `[${ context }] Unexpected error: ${ ( error as Error )?.message }`,
        );
        throw ApiError.internalServerError( 'Database operation failed, please try again later' );
    }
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
            this.handleError( error, 'createUser' );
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
            this.handleError( error, 'findUserById' );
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
            this.handleError( error, 'findUserById' );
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
                    status: 'DELETED',
                    refreshToken: null,
                },
            } )
            return response ? true : false;
        }
        catch ( error )
        {
            this.handleError( error, 'logout' );
        }
    }

    async setUserPassword ( userId: string, password: string )
    {
        try
        {
            const response = await prisma.user.update( {
                where: {
                    id: userId,
                },
                data: {
                    password: password,
                },
            } )
            return response ? true : false;
        }
        catch ( error )
        {
            this.handleError( error, 'updateUserPassword' );
        }
    }

    async linkWithGoogle ( userId: string, googleId: string )
    {
        try
        {
            return await prisma.user.update( {
                where: {
                    id: userId,
                },
                data: {
                    googleId: googleId,
                    isVerified: true,
                    password: null,
                }
            } )
        }
        catch ( error )
        {
            this.handleError( error, 'linkWithGoogle' );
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
            this.handleError( error, 'googleLogin' );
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
            this.handleError( error, 'findUserByGoogleId' );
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
                    refreshToken
                }
            } )
            return response ? true : false;
        } catch ( error )
        {
            this.handleError( error, 'setRefreshToken' );
        }
    }


}

export const authRepository = new AuthRepository();