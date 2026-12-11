import { Router } from "express";
import { verifyJwt } from "../middlewares/auth.middlewares.js";
import { userRouteLimiter } from "../middlewares/ratelimit.middlewares.js";
import { validate } from "../middlewares/validate.middlewares.js";
import { reportValidation } from "../validators/report.validate.js";
import { budgetReport, categoryReport, customReport, monthlyReport } from "../controllers/report.controller.js";
import { cacheResponse } from "../middlewares/response-cache.middlewares.js";

const router = Router();

router.use( userRouteLimiter, verifyJwt );

router.get( "/monthly", validate( reportValidation.month, "query" ), cacheResponse( "reports" ), monthlyReport );
router.get( "/custom", validate( reportValidation.range, "query" ), customReport );
router.get( "/categories", validate( reportValidation.month, "query" ), categoryReport );
router.get( "/budgets", validate( reportValidation.month, "query" ), budgetReport );
export { router as reportRouter };
