import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { transactionService } from "../services/transaction/transaction.service.js";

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

export const createTransactionController = asyncHandler(async (req: Request, res: Response) => res.status(201).json(ApiResponse.created("Transaction created successfully", await transactionService.create(userId(req), req.body))));
export const listTransactionsController = asyncHandler(async (req: Request, res: Response) => {
    const result = await transactionService.list(userId(req), res.locals.validatedQuery);
    return res.status(200).json(ApiResponse.paginated(result.data, result.page, result.limit, result.total, "Transactions retrieved successfully"));
});
export const getTransactionController = asyncHandler(async (req: Request, res: Response) => res.status(200).json(ApiResponse.ok("Transaction retrieved successfully", await transactionService.get(userId(req), routeId(req)))));
export const updateTransactionController = asyncHandler(async (req: Request, res: Response) => res.status(200).json(ApiResponse.ok("Transaction updated successfully", await transactionService.update(userId(req), routeId(req), req.body))));
export const deleteTransactionController = asyncHandler(async (req: Request, res: Response) => {
    await transactionService.delete(userId(req), routeId(req));
    return res.status(200).json(ApiResponse.ok("Transaction deleted successfully", null));
});
