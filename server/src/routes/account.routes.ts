import { Router } from "express";
import { verifyJwt } from "../middlewares/auth.middlewares.js";
import { userRouteLimiter } from "../middlewares/ratelimit.middlewares.js";
import { validate } from "../middlewares/validate.middlewares.js";
import { accountValidation } from "../validators/account.validate.js";
import { createAccountController, deleteAccountController, getAccountController, listAccountsController, updateAccountController } from "../controllers/account.controller.js";

const accountRouter = Router();

accountRouter.use( userRouteLimiter, verifyJwt );

accountRouter.post( "/", validate( accountValidation.create ), createAccountController );

accountRouter.get( "/", listAccountsController );

accountRouter.get( "/:id", validate( accountValidation.params, "params" ), getAccountController );

accountRouter.patch( "/:id", validate( accountValidation.params, "params" ), validate( accountValidation.update ), updateAccountController );

accountRouter.delete( "/:id", validate( accountValidation.params, "params" ), deleteAccountController );

export { accountRouter };
