
import type { JwtPayload, JwtRefreshPayload } from "../../types/payload.types.js";
import jwt, { type Secret, type SignOptions } from "jsonwebtoken";

import type { ICacheRepository } from "../../interfaces/cache.repository.interface.js";
import type { IAuthRepository } from "../../interfaces/auth.repository.interface.js";
import type { IEmailQueueRepository } from "../../interfaces/email_queue.repository.interface.js";
import { env } from "../../config/env.config.js";
import { ApiError } from "../../utils/apiError.js";
import { comparePassword, createHashData, createRowToken, hashPassword, safeEqual } from "../../constants.js";
import { logger } from "../../utils/logger.js";
import type { ForgetPasswordInput, LoginInput, RegisterInput, ResendCodeInput, ResetPasswordInput, VerificationInput } from "../../validators/auth.validate.js";
import { REGISTER_DATA_EXPIRY, RESET_TOKEN_EXPIRY, otpCooldownKey, otpKey, registerKey, resetTokenKey, userProfileCacheKey } from "../../utils/redis.key.js";
import { OtpService } from "./otp.service.js";
import type { GoogleOauthBody } from "../../types/google_oauth_body.types.js";
import { isConflictError, isUniqueViolationOn } from "../../utils/prisma.error_handling.js";
import { randomUUID } from 'node:crypto';
import { cacheRepository } from "../../repositories/cache.repository.js";
import { authRepository } from "../../repositories/auth.repository.js";
import { emailQueueRepository } from "../../repositories/email_repository.repository.js";
import type { UserModel } from "../../../generated/prisma/models.js";


export class AuthService
{

    constructor (
        private readonly redisService: ICacheRepository,
        private readonly authRepository: IAuthRepository,
        private readonly mailsService: IEmailQueueRepository,
        private readonly otpService: OtpService
    ) { }
    /**
     * Run a task in background without blocking the main thread
     * @param task - The task to run
     * @param label - The label to use for logging
     * @param ctx - The context to use for logging
     * @param cleanup - The cleanup function to run if the task fails
     */
    private runInBackground (
        task: () => Promise<unknown>,
        label: string,
        ctx: Record<string, unknown>,
        cleanup?: () => Promise<unknown>,
    ): void
    {
        void ( async () =>
        {
            try { await task(); }
            catch ( err )
            {
                logger.warn( { err, ...ctx }, label );
                if ( cleanup )
                {
                    await cleanup().catch( ( e ) => logger.warn( { err: e, ...ctx }, 'Cleanup failed' ) );
                }
            }
        } )();
    }

    /** Create access and refresh token pair not saved to database */
    private createTokenPair ( user: JwtPayload ): { accessToken: string, refreshToken: string }
    {
        const accessToken = jwt.sign(
            { id: user.id, email: user.email, type: 'access' },
            env.JWT_ACCESS_SECRET as Secret,
            {
                expiresIn: env.JWT_EXPIRES_IN as SignOptions[ 'expiresIn' ],
                jwtid: randomUUID(),
            } as SignOptions,
        );

        const refreshToken = jwt.sign(
            { id: user.id, email: user.email, type: 'refresh' },
            env.JWT_REFRESH_SECRET as Secret,
            {
                expiresIn: env.REFRESH_TOKEN_EXPIRES_IN as SignOptions[ 'expiresIn' ],
                jwtid: randomUUID(),
            } as SignOptions,
        );

        return { accessToken, refreshToken };
    }

    /** issue token pair for login and create user session by saving refresh token to database */
    private async issueSession ( user: JwtPayload ): Promise<{ accessToken: string, refreshToken: string }>
    {
        const pair = this.createTokenPair( user );

        const saved = await this.authRepository.setRefreshToken(
            user.id,
            createHashData( pair.refreshToken ),
        );
        if ( !saved )
        {
            throw ApiError.internalServerError( 'Failed to start session, please try again later' );
        }
        return pair;
    }

    private decodeRefreshToken ( token: string ): JwtRefreshPayload
    {
        let payload: string | jwt.JwtPayload;
        try
        {
            payload = jwt.verify( token, env.JWT_REFRESH_SECRET, { algorithms: [ 'HS256' ] } );
        }
        catch ( error )
        {
            // Check if it's a JsonWebTokenError (includes TokenExpiredError and NotBeforeError)
            if ( !( error instanceof jwt.JsonWebTokenError ) )
            {
                logger.error( { err: error }, 'Unexpected error verifying refresh token' );
            }
            throw ApiError.unauthorized( 'Invalid or expired refresh token' );
        }

        if ( typeof payload !== 'object' ||
            typeof payload.id !== 'string' ||
            typeof payload.email !== 'string' )
        {
            throw ApiError.unauthorized( 'Invalid or expired refresh token' );
        }
        return { id: payload.id, email: payload.email };
    }

    async registerUser ( data: RegisterInput )
    {
        const existingUser = await this.authRepository.getUserByEmail( data.email )
        if ( existingUser )
        {
            throw ApiError.conflict( 'User with this email already exists' )
        }
        const otpResult = await this.otpService.issue( data.email, 'register' );
        if ( !otpResult.ok )
        {
            throw ApiError.tooManyRequests( `Please wait ${ otpResult.retryAfterSeconds } seconds before requesting another code` );
        }
        const { otp } = otpResult;
        const passwordHash = await hashPassword( data.password );

        this.runInBackground(
            () => this.mailsService.VerificationMail( { name: data.fullName, toEmail: data.email, otp } ),
            'Verification mail send failed',
            { email: data.email },
            () => Promise.all( [
                this.otpService.revoke( data.email, 'register' ),
                this.redisService.set( registerKey( data.email ), JSON.stringify( { ...data, password: passwordHash } ), REGISTER_DATA_EXPIRY )
            ] )

        );
        logger.info( { email: data.email }, "User registration issued" )
        return {
            message: "OTP sent successfully , please verify your email"
        }
    }

    async resendOtpCode ( data: ResendCodeInput )
    {
        const cacheUser = await this.redisService.get( registerKey( data.email ) )
        if ( !cacheUser )
        {
            throw ApiError.badRequest( 'Sign Up Session expired, please register again' )
        }

        let fullName: string;
        try
        {
            const registrationData = JSON.parse( cacheUser ) as { fullName?: unknown };
            if ( typeof registrationData.fullName !== 'string' ) throw new Error( 'Registration name missing' );
            fullName = registrationData.fullName;
        }
        catch
        {
            throw ApiError.badRequest( 'Sign Up Session is invalid, please register again' );
        }

        const otpResult = await this.otpService.issue( data.email, 'register' );
        if ( !otpResult.ok )
        {
            throw ApiError.tooManyRequests( `Please wait ${ otpResult.retryAfterSeconds } seconds before requesting another OTP` );
        }

        const { otp } = otpResult;
        this.runInBackground(
            async () => await this.mailsService.VerificationMail( { name: fullName, toEmail: data.email, otp } ),
            'Verification mail resend failed',
            { email: data.email },
            () => this.otpService.revoke( data.email, 'register' )

        );

        logger.info( { email: data.email }, 'Verification OTP resent' );
        return {
            message: 'OTP resent successfully , please verify your email'
        }
    }


    async verifyAndCreateUser ( data: VerificationInput )
    {
        const cacheUser = await this.redisService.get( registerKey( data.email ) )
        if ( !cacheUser )
        {
            throw ApiError.badRequest( 'Your sign-up session has expired. Please register again.' )
        }

        let registrationData: RegisterInput;
        try
        {
            const parsed: unknown = JSON.parse( cacheUser );
            if ( typeof parsed !== 'object' || parsed === null ) throw new Error( 'Invalid registration data' );
            const candidate = parsed as Partial<RegisterInput>;
            if ( typeof candidate.email !== 'string' || candidate.email !== data.email ||
                typeof candidate.fullName !== 'string' || typeof candidate.password !== 'string' )
            {
                throw new Error( 'Invalid registration data' );
            }
            registrationData = candidate as RegisterInput;
        }
        catch
        {
            throw ApiError.badRequest( 'Your sign-up session is invalid. Please register again.' );
        }

        if ( !await this.redisService.get( otpKey( 'register', data.email ) ) )
        {
            throw ApiError.badRequest( 'Your verification code has expired. Please request a new one.' );
        }

        if ( !await this.otpService.verify( data.email, data.otp, 'register' ) )
        {
            throw ApiError.badRequest( 'The verification code is invalid. Please check it and try again.' );
        }

        let createdUser;
        try
        {
            createdUser = await this.authRepository.createUser( {
                email: data.email,
                fullName: registrationData.fullName,
                password: registrationData.password,
            } );
        }
        catch ( err )
        {
            if ( isUniqueViolationOn( err, 'email' ) )
                throw ApiError.conflict( 'User with this email already exists' );
            throw err;
        }

        if ( !createdUser )
        {
            throw ApiError.conflict( 'Failed to create user' );
        }

        const tokenPair = await this.issueSession( { id: createdUser.id, email: createdUser.email } )
        const { accessToken, refreshToken } = tokenPair

        // if welcome mail fails, registration should not fail

        this.runInBackground(
            () => this.mailsService.WellcomeMail( {
                name: createdUser.fullName,
                toEmail: createdUser.email,

            } ),
            'Wellcome mail failed',
            { userId: createdUser.id },
            () => Promise.all( [
                this.redisService.delete( registerKey( data.email ) ),
                this.redisService.delete( otpKey( 'register', data.email ) ),
                this.redisService.delete( otpCooldownKey( 'register', data.email ) ),
            ] )

        );
        logger.info( { email: createdUser.email }, 'User registered successfully' )
        return {
            message: 'User registered successfully',
            data: {
                id: createdUser.id,
                name: createdUser.fullName,
                email: createdUser.email,
                avatar: createdUser.avatar,
                accessToken: accessToken,
                refreshToken: refreshToken
            }
        }
    }

    async loginUser ( data: LoginInput )
    {
        const INVALID_CREDENTIALS = 'Invalid email or password';

        // Use actual hashPassword to maintain consistent timing
        let dummyHashPromise: Promise<string> | undefined;
        const getDummyHash = () => ( dummyHashPromise ??= hashPassword( 'dummy-password-for-timing' ) );

        const user = await this.authRepository.getUserByEmail( data.email );

        const isPasswordValid = await comparePassword( {
            password: data.password,
            hashedPassword: user?.password || await getDummyHash(),
        } );

        if ( !user || !user.password || !isPasswordValid )
        {
            logger.warn( 'Failed login attempt' ); // email লগ করবেন না
            throw ApiError.unauthorized( INVALID_CREDENTIALS );
        }

        const tokenPair = await this.issueSession( { id: user.id, email: user.email } );
        if ( !tokenPair )
        {
            throw ApiError.internalServerError( 'Failed to generate token pair, please try again later' );
        }

        logger.info( { userId: user.id }, 'User logged in successfully' );
        return {
            message: 'User logged in successfully',
            data: {
                id: user.id,
                name: user.fullName,
                email: user.email,
                avatar: user.avatar,
                accessToken: tokenPair.accessToken,
                refreshToken: tokenPair.refreshToken,
            },
        };
    }

    async logout ( userId: string )
    {
        const result = await this.authRepository.logout( userId )
        if ( !result )
        {
            throw ApiError.internalServerError( 'Failed to logout, please try again later' )
        }
        await this.redisService.delete( userProfileCacheKey( userId ) )
        logger.info( { userId }, 'User logged out successfully' )
        return {
            message: 'User logged out successfully',
        }
    }

    async refreshAccessToken ( refreshTokenData: string )
    {
        const decoded = await this.decodeRefreshToken( refreshTokenData );
        const user = await this.authRepository.getUserById( decoded.id );
        if ( !user?.refreshTokens )
        {
            throw ApiError.unauthorized( 'Invalid or expired refresh token' );
        }

        if ( !safeEqual( createHashData( refreshTokenData ), user.refreshTokens ) )
        {
            // when the token is valid but not the current one 
            await this.authRepository.logout( user.id );
            await this.redisService.delete( userProfileCacheKey( user.id ) );
            logger.warn( { userId: user.id }, 'Refresh token reuse detected' );
            throw ApiError.unauthorized( 'Invalid or expired refresh token' );
        }

        const tokenPair = await this.issueSession( { id: user.id, email: user.email } );

        const rotated = await this.authRepository.rotateRefreshToken(
            user.id,
            user.refreshTokens,
            createHashData( tokenPair.refreshToken ),
        );
        if ( !rotated )
        {
            // when another refresh request wins: logout not needed, just reject
            throw ApiError.unauthorized( 'Invalid or expired refresh token' );
        }

        logger.info( { userId: user.id }, 'Refreshed access token' );
        return {
            message: 'Access token refreshed successfully',
            data: { accessToken: tokenPair.accessToken, refreshToken: tokenPair.refreshToken },
        };
    }


    // for mobile app not for web app
    async forgotPassword ( data: ForgetPasswordInput )
    {
        const email = data.email;

        // check if user exists before limit check: same behavior for all emails
        const otpResult = await this.otpService.issue( email, 'reset-password' );
        if ( !otpResult.ok )
        {
            throw ApiError.tooManyRequests( `Please wait ${ otpResult.retryAfterSeconds } seconds before requesting another code` );
        }

        // generate a raw token
        const rawToken = createRowToken();
        const user = await this.authRepository.getUserByEmail( email );
        const hashedToken = createHashData( rawToken );
        if ( user )
        {
            await this.redisService.set(
                resetTokenKey( hashedToken ),
                email,
                RESET_TOKEN_EXPIRY,
            ); // replace old token

            this.runInBackground(
                () => this.mailsService.ResetPasswordMail( { otp: otpResult.otp, toEmail: user.email, name: user.fullName } ),
                'Reset password mail failed',
                { userId: user.id },
                () => Promise.all( [
                    this.otpService.revoke( email, 'reset-password' ),
                    this.redisService.delete( resetTokenKey( hashedToken ) ),
                ] ),
            );
            logger.info( { userId: user.id }, 'Password reset requested' );
        }

        return {
            message: 'If an account exists with this email, a reset code has been sent.',
            rawToken,
        };
    }

    async resetPassword ( data: ResetPasswordInput )
    {
        // 1. token check
        const hashedToken = createHashData( data.token );
        const userEmail = await this.redisService.get( resetTokenKey( hashedToken ) );
        if ( !userEmail )
        {
            throw ApiError.badRequest( 'Invalid or expired reset token' );
        }

        // 2. OTP verify (attempt limit in OtpService)
        if ( !await this.otpService.verify( userEmail, data.otp, 'reset-password' ) )
        {
            throw ApiError.badRequest( 'The verification code is invalid. Please check it and try again.' );
        }

        const user = await this.authRepository.getUserByEmail( userEmail );
        if ( !user )
        {
            throw ApiError.badRequest( 'Invalid or expired reset token' );
        }

        // 3. password change and revoke all sessions
        const hashedPassword = await hashPassword( data.password );
        const updated = await this.authRepository.resetPasswordAndRevokeSessions( user.id, hashedPassword );
        if ( !updated )
        {
            throw ApiError.internalServerError( 'Failed to reset password, please try again later' );
        }

        this.runInBackground(
            () => this.mailsService.PasswordChangedMail( { name: user.fullName, toEmail: user.email } ),
            'Password changed mail failed',
            { userId: user.id },
            () => Promise.all( [
                this.redisService.delete( resetTokenKey( hashedToken ) ),
                this.redisService.delete( userProfileCacheKey( user.id ) ),
            ] )
        );

        logger.info( { userId: user.id }, 'Password reset successfully' );
        return { message: 'Password reset successfully' };
    }


    private async findOrCreateGoogleUser ( profile: GoogleOauthBody )
    {
        const byGoogleId = await this.authRepository.getUserByGoogleId( profile.googleId );
        if ( byGoogleId ) return { user: byGoogleId, isNewUser: false };

        const byEmail = await this.authRepository.getUserByEmail( profile.email );
        if ( byEmail )
        {
            return { user: await this.linkGoogleAccount( byEmail, profile.googleId ), isNewUser: false };
        }

        try
        {
            return { user: await this.authRepository.loginWithGoogle( profile ), isNewUser: true };
        }
        catch ( error )
        {
            // শুধু race condition (concurrent create) ধরুন; বাকি সব error ওপরে যাক
            if ( !isConflictError( error ) ) throw error;

            const raced = await this.authRepository.getUserByGoogleId( profile.googleId );
            if ( raced ) return { user: raced, isNewUser: false };

            const racedByEmail = await this.authRepository.getUserByEmail( profile.email );
            if ( racedByEmail )
            {
                return { user: await this.linkGoogleAccount( racedByEmail, profile.googleId ), isNewUser: false };
            }
            throw error;
        }
    }

    private async linkGoogleAccount ( existing: UserModel, googleId: string ): Promise<UserModel>
    {
        if ( existing.googleId && existing.googleId !== googleId )
        {
            throw ApiError.conflict( 'This email is linked to a different Google account' );
        }

        const linked = await this.authRepository.linkWithGoogle( existing.id, googleId );
        if ( !linked )
        {
            throw ApiError.conflict( 'This email is linked to a different Google account' );
        }

        logger.info( { userId: existing.id }, 'Google account linked' );
        return linked;
    }

    async googleLogin ( data: GoogleOauthBody )
    {
        const { user, isNewUser } = await this.findOrCreateGoogleUser( data );
        if ( !user )
        {
            throw ApiError.conflict( 'Failed to find or create user, try again later' );
        }
        if ( !user.isVerified )
        {
            throw ApiError.forbidden( 'This account is not verified' );
        }


        const { accessToken, refreshToken } = await this.issueSession( { id: user.id, email: user.email } );

        if ( isNewUser )
        {
            this.runInBackground(
                () => this.mailsService.WellcomeMail( { name: user.fullName, toEmail: user.email } ),
                'Welcome mail failed',
                { userId: user.id },
            );
        }

        logger.info( { userId: user.id }, 'User logged in with Google' );
        return {
            message: 'User logged in successfully',
            data: {
                id: user.id,
                name: user.fullName,
                email: user.email,
                avatar: user.avatar,
                accessToken,
                refreshToken,
            },
        };
    }



}


export const authServices = new AuthService(
    cacheRepository,
    authRepository,
    emailQueueRepository,
    new OtpService( cacheRepository ),
);