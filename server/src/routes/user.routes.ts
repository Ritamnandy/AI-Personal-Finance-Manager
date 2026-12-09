
import { Router } from "express";
import { getCurrentUserController, updateProfileController, uploadProfileImageController } from "../controllers/user.controller.js";
import { userValidationScheme } from "../validators/user.validate.js";
import { verifyJwt } from "../middlewares/auth.middlewares.js";
import { profileImageUpload } from "../middlewares/multer.middlewares.js";
import { validate } from "../middlewares/validate.middlewares.js";
import { userRouteLimiter } from "../middlewares/ratelimit.middlewares.js";

const userRouter = Router();

userRouter.use( userRouteLimiter )
userRouter.use( verifyJwt );
userRouter.get( "/me", getCurrentUserController );
userRouter.patch( "/me", validate( userValidationScheme.updateProfile ), updateProfileController );
userRouter.post( "/me/profile-image", profileImageUpload, uploadProfileImageController );

export { userRouter };