

import { Router } from "express"
import { googleLogin, forgotPasswordController, registerController, loginController, verifyEmailController, resendCodeController, resetPasswordController, refreshTokenController, logoutController } from "../controllers/auth.controller.js";
import { forgotPasswordLimiter, loginLimiter, registerLimiter, verifyEmailLimiter, resendCodeLimiter, resetPasswordLimiter, refreshTokenLimiter, googleAuthLimiter, logoutLimiter } from "../middlewares/ratelimit.middlewares.js";
import { validate } from "../middlewares/validate.middlewares.js";
import { valivationScheme } from "../validators/auth.validate.js";
import { verifyJwt } from "../middlewares/auth.middlewares.js";


const authRouter = Router()


authRouter.post( "/google", googleAuthLimiter, validate( valivationScheme.googleLogin ), googleLogin );




authRouter.route( "/register" )
    .post( registerLimiter, validate( valivationScheme.register ), registerController );

authRouter.route( "/login" )
    .post( loginLimiter, validate( valivationScheme.login ), loginController );

authRouter.route( "/verify" )
    .post( verifyEmailLimiter, validate( valivationScheme.verification ), verifyEmailController );

authRouter.route( "/resend-otp" )
    .post( resendCodeLimiter, validate( valivationScheme.resendCode ), resendCodeController );

authRouter.route( "/forgot-password" )
    .post( forgotPasswordLimiter, validate( valivationScheme.forgetPassword ), forgotPasswordController );

authRouter.route( "/reset-password" )
    .post( resetPasswordLimiter, validate( valivationScheme.resetPassword ), resetPasswordController );

authRouter.route( "/refreshtoken" )
    .post( refreshTokenLimiter, refreshTokenController );



authRouter.route( "/logout" )
    .delete( verifyJwt, logoutLimiter, logoutController );

export { authRouter };