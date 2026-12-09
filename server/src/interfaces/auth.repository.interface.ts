import type { UserModel } from "../../generated/prisma/models/User.js"
import type { GoogleOauthBody } from "../types/google_oauth_body.types.js"
import type { RegisterInput } from "../validators/auth.validate.js"




interface IAuthRepository
{
    getUserById: ( id: string ) => Promise<UserModel | null>
    getUserByEmail: ( email: string ) => Promise<UserModel | null>
    setRefreshToken: ( userId: string, refreshToken: string ) => Promise<boolean>
    createUser: ( user: RegisterInput ) => Promise<UserModel | null>
    logout: ( userId: string ) => Promise<boolean>
    resetPasswordAndRevokeSessions ( userId: string, passwordHash: string ): Promise<boolean>
    getUserByGoogleId: ( googleId: string ) => Promise<UserModel | null>
    loginWithGoogle: ( data: GoogleOauthBody ) => Promise<UserModel | null>
    linkWithGoogle: ( userId: string, googleId: string ) => Promise<UserModel | null>
    rotateRefreshToken ( userId: string, oldHash: string, newHash: string ): Promise<boolean>
    getAuthUserById ( id: string ): Promise<{ email: string; id: string; isVerified: boolean; refreshTokens: string | null; } | null>
}

export type { IAuthRepository }