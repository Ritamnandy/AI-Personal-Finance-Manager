import { Router } from "express";
import { verifyJwt } from "../middlewares/auth.middlewares.js";
import { userRouteLimiter } from "../middlewares/ratelimit.middlewares.js";
import { validate } from "../middlewares/validate.middlewares.js";
import { budgetValidation } from "../validators/budget.validate.js";
import { createBudget, deleteBudget, getBudget, getBudgetProgress, getBudgetSummary, listBudgets, updateBudget } from "../controllers/budget.controller.js";

const router = Router();

router.use( userRouteLimiter, verifyJwt );

router.post( "/", validate( budgetValidation.create ), createBudget );

router.get( "/", validate( budgetValidation.query, "query" ), listBudgets );

router.get( "/summary", validate( budgetValidation.query, "query" ), getBudgetSummary );

router.get( "/:id/progress", validate( budgetValidation.params, "params" ), getBudgetProgress );

router.get( "/:id", validate( budgetValidation.params, "params" ), getBudget );

router.patch( "/:id", validate( budgetValidation.params, "params" ), validate( budgetValidation.update ), updateBudget );

router.delete( "/:id", validate( budgetValidation.params, "params" ), deleteBudget );


export { router as budgetRouter };
