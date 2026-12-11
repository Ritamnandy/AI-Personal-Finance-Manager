import { Router } from "express";
import { verifyJwt } from "../middlewares/auth.middlewares.js";
import { userRouteLimiter } from "../middlewares/ratelimit.middlewares.js";
import { validate } from "../middlewares/validate.middlewares.js";
import { transactionValidation } from "../validators/transaction.validate.js";
import { createTransactionController, deleteTransactionController, getTransactionController, listTransactionsController, updateTransactionController } from "../controllers/transaction.controller.js";
import { cacheResponse, invalidateResponseCache } from "../middlewares/response-cache.middlewares.js";

const transactionRouter = Router();

transactionRouter.use( userRouteLimiter, verifyJwt );

transactionRouter.post( "/", validate( transactionValidation.create ), invalidateResponseCache( "transactions", "analytics", "reports", "budgets" ), createTransactionController );

transactionRouter.get( "/", validate( transactionValidation.query, "query" ), cacheResponse( "transactions" ), listTransactionsController );

transactionRouter.get( "/:id", validate( transactionValidation.params, "params" ), cacheResponse( "transactions" ), getTransactionController );

transactionRouter.patch( "/:id", validate( transactionValidation.params, "params" ), validate( transactionValidation.update ), invalidateResponseCache( "transactions", "analytics", "reports", "budgets" ), updateTransactionController );
transactionRouter.delete("/:id", validate(transactionValidation.params, "params"), invalidateResponseCache( "transactions", "analytics", "reports", "budgets" ), deleteTransactionController);

export { transactionRouter };
