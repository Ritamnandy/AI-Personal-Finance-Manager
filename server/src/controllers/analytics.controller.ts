import type { Request, Response } from "express";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { analyticsService } from "../services/analytics/analytics.service.js";
const userId = (req: Request) => { const id = req.user?.id; if (!id) throw ApiError.unauthorized("Unauthorized request"); return id; };
export const analyticsOverview = asyncHandler(async (req: Request, res: Response) => res.status(200).json(ApiResponse.ok("Financial overview retrieved successfully", await analyticsService.overview(userId(req), res.locals.validatedQuery.month))));
export const analyticsMonthly = asyncHandler(async (req: Request, res: Response) => res.status(200).json(ApiResponse.ok("Monthly analytics retrieved successfully", await analyticsService.monthly(userId(req), res.locals.validatedQuery.month))));
export const analyticsCategories = asyncHandler(async (req: Request, res: Response) => {
    const q = res.locals.validatedQuery as { month?: string; type?: "INCOME" | "EXPENSE" };
    const month = q.month ?? new Date().toISOString().slice(0, 7);
    const [expenses, income] = await Promise.all([analyticsService.categories(userId(req), month, "EXPENSE"), analyticsService.categories(userId(req), month, "INCOME")]);
    return res.status(200).json(ApiResponse.ok("Category analytics retrieved successfully", { month, expenses, income }));
});
export const analyticsTrends = asyncHandler(async (req: Request, res: Response) => res.status(200).json(ApiResponse.ok("Daily trends retrieved successfully", await analyticsService.trends(userId(req), res.locals.validatedQuery))));
export const analyticsMonthlyTrends = asyncHandler(async (req: Request, res: Response) => res.status(200).json(ApiResponse.ok("Monthly trends retrieved successfully", await analyticsService.monthlyTrend(userId(req), res.locals.validatedQuery.month ?? new Date().toISOString().slice(0, 7)))));
export const analyticsComparison = asyncHandler(async (req: Request, res: Response) => res.status(200).json(ApiResponse.ok("Monthly comparison retrieved successfully", await analyticsService.comparison(userId(req), res.locals.validatedQuery.month))));
