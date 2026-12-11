import { Router } from "express";
import { verifyJwt } from "../middlewares/auth.middlewares.js";
import { userRouteLimiter } from "../middlewares/ratelimit.middlewares.js";
import { validate } from "../middlewares/validate.middlewares.js";
import { accountValidation } from "../validators/account.validate.js";
import { createAccountController, deleteAccountController, getAccountController, listAccountsController, updateAccountController } from "../controllers/account.controller.js";
import { cacheResponse, invalidateResponseCache } from "../middlewares/response-cache.middlewares.js";

const accountRouter = Router();

accountRouter.use( userRouteLimiter, verifyJwt );

accountRouter.post( "/", validate( accountValidation.create ), invalidateResponseCache( "accounts", "transactions", "analytics", "reports" ), createAccountController );

accountRouter.get( "/", cacheResponse( "accounts" ), listAccountsController );

accountRouter.get( "/:id", validate( accountValidation.params, "params" ), getAccountController );

accountRouter.patch( "/:id", validate( accountValidation.params, "params" ), validate( accountValidation.update ), invalidateResponseCache( "accounts", "transactions", "analytics", "reports" ), updateAccountController );

accountRouter.delete( "/:id", validate( accountValidation.params, "params" ), invalidateResponseCache( "accounts", "transactions", "analytics", "reports" ), deleteAccountController );

export { accountRouter };
