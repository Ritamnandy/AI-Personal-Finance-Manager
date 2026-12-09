import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { accountService } from "../services/account/account.service.js";

function userId(req: Request) {
    const id = req.user?.id;
    if (!id) throw ApiError.unauthorized("Unauthorized request");
    return id;
}
function routeId(req: Request) {
    const id = req.params.id;
    if (typeof id !== "string") throw ApiError.badRequest("Invalid resource ID");
    return id;
}

export const createAccountController = asyncHandler(async (req: Request, res: Response) => res.status(201).json(ApiResponse.created("Account created successfully", await accountService.create(userId(req), req.body))));
export const listAccountsController = asyncHandler(async (req: Request, res: Response) => res.status(200).json(ApiResponse.ok("Accounts retrieved successfully", await accountService.list(userId(req)))));
export const getAccountController = asyncHandler(async (req: Request, res: Response) => res.status(200).json(ApiResponse.ok("Account retrieved successfully", await accountService.get(userId(req), routeId(req)))));
export const updateAccountController = asyncHandler(async (req: Request, res: Response) => res.status(200).json(ApiResponse.ok("Account updated successfully", await accountService.update(userId(req), routeId(req), req.body))));
export const deleteAccountController = asyncHandler(async (req: Request, res: Response) => {
    await accountService.delete(userId(req), routeId(req));
    return res.status(200).json(ApiResponse.ok("Account deleted successfully", null));
});
