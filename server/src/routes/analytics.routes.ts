import { Router } from "express";
import { verifyJwt } from "../middlewares/auth.middlewares.js";
import { userRouteLimiter } from "../middlewares/ratelimit.middlewares.js";
import { validate } from "../middlewares/validate.middlewares.js";
import { analyticsValidation } from "../validators/analytics.validate.js";
import { analyticsCategories, analyticsComparison, analyticsMonthly, analyticsMonthlyTrends, analyticsOverview, analyticsTrends } from "../controllers/analytics.controller.js";

const router = Router();

router.use( userRouteLimiter, verifyJwt );


router.get( "/overview", validate( analyticsValidation.monthQuery, "query" ), analyticsOverview );

router.get( "/monthly", validate( analyticsValidation.monthQuery, "query" ), analyticsMonthly );

router.get( "/categories", validate( analyticsValidation.monthQuery, "query" ), analyticsCategories );

router.get( "/trends", validate( analyticsValidation.rangeQuery, "query" ), analyticsTrends );

router.get( "/trends/monthly", validate( analyticsValidation.monthQuery, "query" ), analyticsMonthlyTrends );

router.get( "/comparison", validate( analyticsValidation.monthQuery, "query" ), analyticsComparison );

export { router as analyticsRouter };
