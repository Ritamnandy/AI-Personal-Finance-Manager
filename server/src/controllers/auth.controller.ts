
import { asyncHandler } from "..//utils/asyncHandler.js";
import { authServices } from "../services/auth/auth.service.js"
import { ApiResponse } from "../utils/apiResponse.js";
import type { Request, Response } from "express";
import { ApiError } from "../utils/apiError.js";
import { verifyGoogleIdToken } from "../oauth/google.oauth.js";


const registerController = asyncHandler( async ( req: Request, res: Response ) =>
{

    const response = await authServices.registerUser( req.body );
    return res.status( 202 ).json( ApiResponse.accepted( response.message ) );
} )

const verifyEmailController = asyncHandler( async ( req: Request, res: Response ) =>
{

    const response = await authServices.verifyAndCreateUser( req.body );
    return res.status( 200 ).json( ApiResponse.ok( response.message, response.data ) );
} )





const resendCodeController = asyncHandler( async ( req: Request, res: Response ) =>
{
    const response = await authServices.resendOtpCode( req.body );
    return res.status( 200 ).json( ApiResponse.ok( response.message, "" ) );
} )

const loginController = asyncHandler( async ( req: Request, res: Response ) =>
{

    const response = await authServices.loginUser( req.body );

    return res.status( 200 ).json( ApiResponse.ok( response.message, response.data ) );
} )


const logoutController = asyncHandler( async ( req: Request, res: Response ) =>
{
    const user = req.user
    if ( !user || typeof user.id !== "string" )
    {
        return res.status( 401 ).json( ApiError.unauthorized( "Unauthorized request", [ "User not found" ] ) );
    }
    await authServices.logout( user.id );
    return res.status( 200 ).json( ApiResponse.ok( "Logout successful", "user logged out successfully" ) );
} )


const refreshTokenController = asyncHandler( async ( req: Request, res: Response ) =>
{
    const token = req.body?.token ?? req.body?.refreshToken ?? req.cookies?.refreshToken;
    if ( typeof token !== "string" || token.length === 0 )
    {
        throw ApiError.unauthorized( "Refresh token is required" );
    }
    const response = await authServices.refreshAccessToken( token );
    return res.status( 200 ).json( ApiResponse.ok( response.message, response.data ) );
} )


const forgotPasswordController = asyncHandler( async ( req: Request, res: Response ) =>
{
    const response = await authServices.forgotPassword( req.body );
    return res.status( 200 ).json( ApiResponse.ok( response.message, {
        token: response.rawToken
    } ) );
} )


const resetPasswordController = asyncHandler( async ( req: Request, res: Response ) =>
{

    const response = await authServices.resetPassword( req.body );
    return res.status( 200 ).json( ApiResponse.ok( response.message, "" ) );
} )



// ++++ social login +++++++

const googleLogin = asyncHandler( async ( req: Request, res: Response ) =>
{
    const profile = await verifyGoogleIdToken( req.body.idToken as string );
    const response = await authServices.googleLogin( profile );
    return res.status( 200 ).json( ApiResponse.ok( response.message, response.data ) );

} )

export
{
    registerController,
    verifyEmailController,
    resendCodeController,
    loginController,
    logoutController,
    refreshTokenController,
    forgotPasswordController,
    resetPasswordController,
    googleLogin
}