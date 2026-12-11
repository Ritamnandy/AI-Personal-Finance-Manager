import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { aiService } from "./ai.service.js";
import { invalidateResponseCacheForUser } from "../middlewares/response-cache.middlewares.js";
import { logger } from "../utils/logger.js";
import { errorDetails } from "../observability/error-details.js";

const isProduction = process.env.NODE_ENV === "production";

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

const streamHandler = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) throw ApiError.unauthorized("Unauthorized request");

    const abortController = new AbortController();
    const onClose = () => {
        if (!res.writableEnded) {
            abortController.abort(new Error("AI stream client disconnected"));
        }
    };
    res.on("close", onClose);
    res.status(200).set({
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
    });
    res.flushHeaders();

    const sendEvent = (event: string, data: unknown) => {
        if (res.destroyed || res.writableEnded) return;
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        (res as Response & { flush?: () => void }).flush?.();
    };

    try {
        const result = await aiService.chat(
            userId,
            req.body.message,
            req.body.conversationId,
            {
                signal: abortController.signal,
                onToolProgress: (message) => sendEvent("status", { message }),
            },
        );
        await invalidateResponseCacheForUser(
            userId,
            "ai-conversations",
            "transactions",
            "budgets",
            "analytics",
            "reports",
        );
        sendEvent(
            "complete",
            ApiResponse.ok("AI response generated successfully", result),
        );
    } catch (error) {
        const statusCode = error instanceof ApiError ? error.statusCode : 500;
        const details = {
            requestId: req.requestId,
            method: req.method,
            path: req.path,
            statusCode,
            ...errorDetails(error, !isProduction && statusCode >= 500),
        };
        if (!isProduction) {
            if (statusCode >= 500) {
                logger.error(details, "AI stream request failed");
            } else {
                logger.warn(details, "AI stream request rejected");
            }
        }
        if (!res.destroyed && !res.writableEnded) {
            const operationalError =
                error instanceof ApiError && error.isOperational;
            sendEvent("error", {
                statusCode,
                message: operationalError
                    ? error.message
                    : "Something went wrong. Please try again.",
            });
        }
    } finally {
        res.off("close", onClose);
        if (!res.destroyed && !res.writableEnded) res.end();
    }
});

export { streamHandler as chatStreamController };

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
