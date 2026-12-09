import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { aiService } from "./ai.service.js";
const handler = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) throw ApiError.unauthorized("Unauthorized request");
    const result = await aiService.chat(userId, req.body.message, req.body.conversationId);
    return res.status(200).json(ApiResponse.ok("AI response generated successfully", result));
});
export { handler as chatController };
