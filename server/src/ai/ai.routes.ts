import { Router } from "express";
import { z } from "zod";
import { verifyJwt } from "../middlewares/auth.middlewares.js";
import { aiRouteLimiter } from "../middlewares/ratelimit.middlewares.js";
import { validate } from "../middlewares/validate.middlewares.js";
import { chatController } from "./ai.controller.js";

const bodySchema = z.object( { message: z.string().trim().min( 1 ).max( 4000 ), conversationId: z.string().uuid().optional() } ).strict();


const router = Router();

router.use( aiRouteLimiter, verifyJwt );
router.post( "/chat", validate( bodySchema ), chatController );
export { router as aiRouter };
