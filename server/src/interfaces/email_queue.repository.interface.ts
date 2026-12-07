
import type { ChangedPasswordConfirmation, ResetPassword, VerifyEmail, WellcomeMail } from "../types/email.types.js";





export interface IEmailQueueRepository
{
    VerificationMail: ( data: VerifyEmail ) => Promise<void>;
    ResetPasswordMail: ( data: ResetPassword ) => Promise<void>;
    WellcomeMail: ( data: WellcomeMail ) => Promise<void>;
    PasswordChangedMail: ( data: ChangedPasswordConfirmation ) => Promise<void>;
}