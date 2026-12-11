import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { aiService } from "./ai.service.js";

const handler = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) throw ApiError.unauthorized("Unauthorized request");
    const result = await aiService.chat(
        userId,
        req.body.message,
        req.body.conversationId,
    );
    return res
        .status(200)
        .json(ApiResponse.ok("AI response generated successfully", result));
});
export { handler as chatController };

export const conversationsController = asyncHandler(
    async (req: Request, res: Response) => {
        const userId = req.user?.id;
        if (!userId) throw ApiError.unauthorized("Unauthorized request");
        const { page, limit } = res.locals.validatedQuery as {
            page: number;
            limit: number;
        };
        const result = await aiService.conversations(userId, page, limit);
        return res
            .status(200)
            .json(
                ApiResponse.ok(
                    "AI conversations retrieved successfully",
                    result,
                ),
            );
    },
);

export const getConversationController = asyncHandler(
    async (req: Request, res: Response) => {
        const userId = req.user?.id;
        const conversationId = req.params.id;
        if (!userId) throw ApiError.unauthorized("Unauthorized request");
        if (typeof conversationId !== "string")
            throw ApiError.badRequest("Invalid conversation ID");
        const result = await aiService.conversation(userId, conversationId);
        if (!result) throw ApiError.notFound("Conversation not found");
        return res
            .status(200)
            .json(
                ApiResponse.ok(
                    "AI conversation retrieved successfully",
                    result,
                ),
            );
    },
);

export const conversationMessagesController = asyncHandler(
    async (req: Request, res: Response) => {
        const userId = req.user?.id;
        const conversationId = req.params.id;
        if (!userId) throw ApiError.unauthorized("Unauthorized request");
        if (typeof conversationId !== "string")
            throw ApiError.badRequest("Invalid conversation ID");
        const { page, limit } = res.locals.validatedQuery as {
            page: number;
            limit: number;
        };
        const result = await aiService.messages(
            userId,
            conversationId,
            page,
            limit,
        );
        if (!result) throw ApiError.notFound("Conversation not found");
        return res
            .status(200)
            .json(ApiResponse.ok("AI messages retrieved successfully", result));
    },
);

export const deleteConversationController = asyncHandler(
    async (req: Request, res: Response) => {
        const userId = req.user?.id;
        const conversationId = req.params.id;
        if (!userId) throw ApiError.unauthorized("Unauthorized request");
        if (typeof conversationId !== "string")
            throw ApiError.badRequest("Invalid conversation ID");
        if (!(await aiService.deleteConversation(userId, conversationId)))
            throw ApiError.notFound("Conversation not found");
        return res
            .status(200)
            .json(ApiResponse.ok("AI conversation deleted successfully", null));
    },
);
