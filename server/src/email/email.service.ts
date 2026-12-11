import Nodemailer from "nodemailer"
import { passwordChangedTemplate, resetPasswordTemplate, verifyEmailTemplate, welcomeTemplate } from "./templates/email.templetes.js"
import { logger } from "../utils/logger.js";
import type { ChangedPasswordConfirmation, ResetPassword, VerifyEmail, WellcomeMail } from "../types/email.types.js";
import { env } from "../config/env.config.js";

const transporter = Nodemailer.createTransport( {
    service: "gmail",
    host: env.MAIL_HOST,
    port: env.MAIL_PORT,
    secure: false,
    auth: {
        user: env.MAIL_USER,
        pass: env.MAIL_PASSWORD,
    },
} );


const sendMail = async (
    to: string,
    subject: string,
    html: string,
) =>
{
    try
    {
        await transporter.sendMail( {
            from: `"FinPilot" <${ env.MAIL_USER }`,
            to,
            subject,
            html,
        } );
        logger.info( `Email sent successfully` );
    } catch ( error )
    {
        logger.error( { error }, "Failed to send email" );
        throw error instanceof Error ? error : new Error( "Failed to send verification email" );
    }

}





// ---- one method per email type ----

const sendWelcomeEmail = ( { toEmail, name }: WellcomeMail ) =>
{
    return sendMail( toEmail, `Welcome to Finance Manager!`, welcomeTemplate( name ) );
}

const sendVerifyEmailMail = ( { toEmail, name, otp }: VerifyEmail ) =>
{
    return sendMail( toEmail, 'Verify your email', verifyEmailTemplate( otp, name, 10 ) );
}

const sendResetPasswordMail = ( { toEmail, name, otp }: ResetPassword ) =>
{
    return sendMail( toEmail, 'Reset your password', resetPasswordTemplate( otp, name, 10 ) );
}

const sendPasswordChangedMail = ( { toEmail, name }: ChangedPasswordConfirmation ) =>
{
    return sendMail( toEmail, 'Your password was changed', passwordChangedTemplate( name ) );
}

export
{
    sendWelcomeEmail,
    sendVerifyEmailMail,
    sendResetPasswordMail,
    sendPasswordChangedMail,
}