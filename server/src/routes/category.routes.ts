import { Router } from "express";
import { verifyJwt } from "../middlewares/auth.middlewares.js";
import { userRouteLimiter } from "../middlewares/ratelimit.middlewares.js";
import { validate } from "../middlewares/validate.middlewares.js";
import { categoryValidation } from "../validators/category.validate.js";
import { createCategory, deleteCategory, getCategory, listCategories, updateCategory } from "../controllers/category.controller.js";
import { cacheResponse, invalidateResponseCache } from "../middlewares/response-cache.middlewares.js";

const router = Router();

router.use( userRouteLimiter, verifyJwt );

router.post( "/", validate( categoryValidation.create ), invalidateResponseCache( "categories", "transactions", "analytics", "reports" ), createCategory );

router.get( "/", validate( categoryValidation.query, "query" ), cacheResponse( "categories" ), listCategories );

router.get( "/search", validate( categoryValidation.query, "query" ), cacheResponse( "categories" ), listCategories );

router.get( "/:id", validate( categoryValidation.params, "params" ), getCategory );
router.patch( "/:id", validate( categoryValidation.params, "params" ), validate(
    categoryValidation.update ), invalidateResponseCache( "categories", "transactions", "analytics", "reports" ), updateCategory );

router.delete( "/:id", validate( categoryValidation.params, "params" ), invalidateResponseCache( "categories", "transactions", "analytics", "reports" ), deleteCategory );

export { router as categoryRouter };
