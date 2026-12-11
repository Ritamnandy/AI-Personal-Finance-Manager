
import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { userService } from "../services/user/user.service.js";

const getUserId = ( req: Request ): string =>
{
    const userId = req.user?.id;
    if ( typeof userId !== "string" || userId.length === 0 ) throw ApiError.unauthorized( "Unauthorized request" );
    return userId;
};

const getCurrentUserController = asyncHandler( async ( req: Request, res: Response ) =>
{
    const user = await userService.getCurrentUser( getUserId( req ) );
    return res.status( 200 ).json( ApiResponse.ok( "Current user retrieved successfully", user ) );
} );

const updateProfileController = asyncHandler( async ( req: Request, res: Response ) =>
{
    const user = await userService.updateProfile( getUserId( req ), req.body );
    return res.status( 200 ).json( ApiResponse.ok( "Profile updated successfully", user ) );
} );

const uploadProfileImageController = asyncHandler( async ( req: Request, res: Response ) =>
{
    if ( !req.file ) throw ApiError.badRequest( "Profile image is required" );
    const user = await userService.uploadProfileImage( getUserId( req ), req.file );
    return res.status( 200 ).json( ApiResponse.ok( "Profile image updated successfully", user ) );
} );

const deleteAccountController = asyncHandler( async ( req: Request, res: Response ) =>
{
    await userService.deleteAccount( getUserId( req ) );
    return res.status( 200 ).json( ApiResponse.ok( "Account permanently deleted", null ) );
} );

export { getCurrentUserController, updateProfileController, uploadProfileImageController, deleteAccountController };
