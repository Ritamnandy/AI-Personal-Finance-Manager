
import { PasswordChangedMail, ResetPasswordMail, VerifyEmailMail, WellComeMail } from "../constants.js";
import { FirstQueue, SecondQueue } from "../jobs/queue.jobs.js";
import type { IEmailQueueRepository } from "../interfaces/email_queue.repository.interface.js";
import type { ChangedPasswordConfirmation, ResetPassword, VerifyEmail, WellcomeMail } from "../types/email.types.js";
import { EMAIL_RETRY_OPTIONS } from "../jobs/email_retry.jobs.js";


const option = {
    ...EMAIL_RETRY_OPTIONS,
    removeOnComplete: true,
    removeOnFail: true,

}


class EmailQueueRepository implements IEmailQueueRepository
{
    public async VerificationMail ( data: VerifyEmail ): Promise<void>
    {
        await FirstQueue.add( VerifyEmailMail, data, option );
    }

    public async ResetPasswordMail ( data: ResetPassword ): Promise<void>
    {
        await FirstQueue.add( ResetPasswordMail, data, option );
    }



    public async WellcomeMail ( data: WellcomeMail ): Promise<void>
    {
        await SecondQueue.add( WellComeMail, data, option );
    }
    public async PasswordChangedMail ( data: ChangedPasswordConfirmation ): Promise<void>
    {
        await SecondQueue.add( PasswordChangedMail, data, option );
    }
}

export const emailQueueRepository = new EmailQueueRepository();