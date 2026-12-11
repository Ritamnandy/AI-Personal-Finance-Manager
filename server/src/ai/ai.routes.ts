import { Router } from "express";
import { z } from "zod";
import { verifyJwt } from "../middlewares/auth.middlewares.js";
import { aiRouteLimiter } from "../middlewares/ratelimit.middlewares.js";
import { validate } from "../middlewares/validate.middlewares.js";
import {
    chatController,
    chatStreamController,
    conversationsController,
    conversationMessagesController,
    deleteConversationController,
    getConversationController,
} from "./ai.controller.js";
import {
    cacheResponse,
    invalidateResponseCache,
} from "../middlewares/response-cache.middlewares.js";

const bodySchema = z
    .object({
        message: z.string().trim().min(1).max(4000),
        conversationId: z.string().uuid().optional(),
    })
    .strict();
const idSchema = z.object({ id: z.string().uuid() }).strict();
const pageSchema = z
    .object({
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(30),
    })
    .strict();

const router = Router();

router.use(verifyJwt, aiRouteLimiter);
router.post("/chat/stream", validate(bodySchema), chatStreamController);
router.post(
    "/chat",
    validate(bodySchema),
    invalidateResponseCache(
        "ai-conversations",
        "transactions",
        "budgets",
        "analytics",
        "reports",
    ),
    chatController,
);
router.get(
    "/conversations",
    validate(pageSchema, "query"),
    cacheResponse("ai-conversations"),
    conversationsController,
);
router.get(
    "/conversations/:id/messages",
    validate(idSchema, "params"),
    validate(pageSchema, "query"),
    cacheResponse("ai-conversations"),
    conversationMessagesController,
);
router.get(
    "/conversations/:id",
    validate(idSchema, "params"),
    cacheResponse("ai-conversations"),
    getConversationController,
);
router.delete(
    "/conversations/:id",
    validate(idSchema, "params"),
    invalidateResponseCache("ai-conversations"),
    deleteConversationController,
);
export { router as aiRouter };
