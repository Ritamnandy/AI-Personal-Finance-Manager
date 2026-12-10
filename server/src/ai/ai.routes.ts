import { Router } from "express";
import { z } from "zod";
import { verifyJwt } from "../middlewares/auth.middlewares.js";
import { aiRouteLimiter } from "../middlewares/ratelimit.middlewares.js";
import { validate } from "../middlewares/validate.middlewares.js";
import { chatController, conversationsController, conversationMessagesController, deleteConversationController } from "./ai.controller.js";

const bodySchema = z.object( { message: z.string().trim().min( 1 ).max( 4000 ), conversationId: z.string().uuid().optional() } ).strict();
const idSchema = z.object( { id: z.string().uuid() } ).strict();
const pageSchema = z.object( { page: z.coerce.number().int().min( 1 ).default( 1 ), limit: z.coerce.number().int().min( 1 ).max( 100 ).default( 30 ) } ).strict();


const router = Router();

router.use( verifyJwt, aiRouteLimiter );
router.post( "/chat", validate( bodySchema ), chatController );
router.get( "/conversations", validate( pageSchema, "query" ), conversationsController );
router.get( "/conversations/:id/messages", validate( idSchema, "params" ), validate( pageSchema, "query" ), conversationMessagesController );
router.delete( "/conversations/:id", validate( idSchema, "params" ), deleteConversationController );
export { router as aiRouter };
