import { Router } from "express";
import { verifyJwt } from "../middlewares/auth.middlewares.js";
import { userRouteLimiter } from "../middlewares/ratelimit.middlewares.js";
import { validate } from "../middlewares/validate.middlewares.js";
import { transactionValidation } from "../validators/transaction.validate.js";
import { createTransactionController, deleteTransactionController, getTransactionController, listTransactionsController, updateTransactionController } from "../controllers/transaction.controller.js";

const transactionRouter = Router();

transactionRouter.use( userRouteLimiter, verifyJwt );

transactionRouter.post( "/", validate( transactionValidation.create ), createTransactionController );

transactionRouter.get( "/", validate( transactionValidation.query, "query" ), listTransactionsController );

transactionRouter.get( "/:id", validate( transactionValidation.params, "params" ), getTransactionController );

transactionRouter.patch( "/:id", validate( transactionValidation.params, "params" ), validate( transactionValidation.update ), updateTransactionController );
transactionRouter.delete("/:id", validate(transactionValidation.params, "params"), deleteTransactionController);

export { transactionRouter };
