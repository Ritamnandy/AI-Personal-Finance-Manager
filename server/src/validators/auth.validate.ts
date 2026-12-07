import z from "zod";

/* -------------------------------------------------------------------------- */
/*  Reusable field definitions (single source of truth)                       */
/* -------------------------------------------------------------------------- */

const emailField = z
    .string( { message: "Email is required" } )
    .trim()
    .toLowerCase()
    .min( 1, { message: "Email is required" } )
    .max( 100, { message: "Email must be at most 100 characters long" } )
    .email( { message: "Invalid email address" } );

const fullNameField = z
    .string( { message: "fullName is required" } )
    .trim()
    .min( 3, { message: "fullName must be at least 3 characters long" } )
    .max( 50, { message: "fullName must be at most 50 characters long" } )
    .regex( /^[\p{L}\p{M}\s'.-]+$/u, {
        message: "fullName can only contain letters, spaces, apostrophes, dots and hyphens",
    } );

// Strong rules: ONLY for creating / changing a password.
// NOTE: passwords are intentionally NOT trimmed. Trimming silently changes
// what the user typed and can lock them out.
const newPasswordField = z
    .string( { message: "Password is required" } )
    .min( 8, { message: "Password must be at least 8 characters long" } )
    .max( 64, { message: "Password must be at most 64 characters long" } )
    .regex( /[A-Z]/, { message: "Password must contain at least one uppercase letter" } )
    .regex( /[a-z]/, { message: "Password must contain at least one lowercase letter" } )
    .regex( /[0-9]/, { message: "Password must contain at least one digit" } )
    .regex( /[^A-Za-z0-9]/, { message: "Password must contain at least one special character" } );

// Login: do NOT re-check complexity. It leaks your password policy and
// would block users whose older password predates a policy change.
const loginPasswordField = z
    .string( { message: "Password is required" } )
    .min( 1, { message: "Password is required" } )
    .max( 64, { message: "Password must be at most 64 characters long" } );

const otpField = z
    .string( { message: "Otp is required" } )
    .trim()
    .regex( /^\d{6}$/, { message: "Otp must be exactly 6 digits" } );

/* -------------------------------------------------------------------------- */
/*  Schemas. .strict() rejects any field that is not declared here            */
/* -------------------------------------------------------------------------- */

const registerSchema = z
    .object( {
        fullName: fullNameField,
        email: emailField,
        password: newPasswordField,
    } )
    .strict();

const loginSchema = z
    .object( {
        email: emailField,
        password: loginPasswordField,
    } )
    .strict();

const googleLoginSchema = z
    .object( {
        idToken: z
            .string( { message: "Google ID token is required" } )
            .trim()
            .min( 1, "Google ID token is required" )
            .max( 8192, "Invalid Google ID token" ),
    } )
    .strict();

const verificationSchema = z
    .object( {
        email: emailField,
        otp: otpField,
    } )
    .strict();

const forgetPasswordSchema = z
    .object( {
        email: emailField,
    } )
    .strict();

const resetpasswordSchema = z
    .object( {
        token: z
            .string( { message: "Token is required" } )
            .trim()
            .min( 1, { message: "Token is required" } )
            .max( 2048, { message: "Invalid token" } ),
        otp: otpField,
        password: newPasswordField,
    } )
    .strict();

const logoutSchema = z
    .object( {
        refreshToken: z
            .string( { message: "Refresh token is required" } )
            .trim()
            .min( 1, { message: "Refresh token is required" } )
            .max( 2048, { message: "Invalid refresh token" } ),
    } )
    .strict();

const resendCodeSchema = z
    .object( {
        email: emailField,
    } )
    .strict();

// Only fullName is editable. Anything else (role, isVerified, email...) is rejected.
const updateProfileSchema = z
    .object( {
        fullName: fullNameField.optional(),
    } )
    .strict()
    .refine(
        ( data ) => Object.keys( data ).length > 0,
        { message: "At least one field is required to update" }
    );

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

type RegisterInput = z.infer<typeof registerSchema>
type LoginInput = z.infer<typeof loginSchema>
type GoogleLoginInput = z.infer<typeof googleLoginSchema>
type VerificationInput = z.infer<typeof verificationSchema>
type ForgetPasswordInput = z.infer<typeof forgetPasswordSchema>
type ResetPasswordInput = z.infer<typeof resetpasswordSchema>
type ResendCodeInput = z.infer<typeof resendCodeSchema>
type LogoutInput = z.infer<typeof logoutSchema>
type UpdateProfileInput = z.infer<typeof updateProfileSchema>

// (kept your original export name so existing imports don't break)
export const valivationScheme = {
    register: registerSchema,
    login: loginSchema,
    googleLogin: googleLoginSchema,
    verification: verificationSchema,
    forgetPassword: forgetPasswordSchema,
    resetPassword: resetpasswordSchema,
    resendCode: resendCodeSchema,
    updateProfile: updateProfileSchema,
    logout: logoutSchema,
}

export type {
    RegisterInput,
    LoginInput,
    GoogleLoginInput,
    VerificationInput,
    ForgetPasswordInput,
    ResetPasswordInput,
    ResendCodeInput,
    LogoutInput,
    UpdateProfileInput,
}




