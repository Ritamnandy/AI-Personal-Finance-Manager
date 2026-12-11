

import { Worker, Job } from "bullmq";
import { PasswordChangedMail, QUEUE_NAME, ResetPasswordMail, SECOND_QUEUE_NAME, VerifyEmailMail, WellComeMail as WellcomeMailConstant } from "../constants.js";
import { sendPasswordChangedMail, sendResetPasswordMail, sendVerifyEmailMail, sendWelcomeEmail } from "../email/email.service.js";
import type { ChangedPasswordConfirmation, ResetPassword, VerifyEmail, WellcomeMail } from "../types/email.types.js";
import { logger } from "../utils/logger.js";
import { connection } from "../config/redis.config.js";
import { errorDetails } from "../observability/error-details.js";

// email worker for(verification, reset password mail)
const firstWorker = new Worker( QUEUE_NAME, async ( job: Job ) =>
{
    switch ( job.name )
    {
        case VerifyEmailMail: {
            const { name, otp, toEmail } = job.data as VerifyEmail;
            await sendVerifyEmailMail( { toEmail, name, otp } );
            break;
        }
        case ResetPasswordMail: {
            const { otp, name, toEmail } = job.data as ResetPassword;
            await sendResetPasswordMail( { otp, name, toEmail } );
            break;
        }
        default:
            logger.warn( `Unknown job name: ${ job.name }` );
            break;
    }
}, {
    connection: {
        url: connection.url
    }, concurrency: 5
} );


const secondWorker = new Worker( SECOND_QUEUE_NAME, async ( job: Job ) =>
{
    switch ( job.name )
    {
        case PasswordChangedMail: {
            const { name, toEmail } = job.data as ChangedPasswordConfirmation;
            await sendPasswordChangedMail( { toEmail, name } );
            break;
        }
        case WellcomeMailConstant: {
            const { name, toEmail } = job.data as WellcomeMail;
            await sendWelcomeEmail( { toEmail, name } );
            break;
        }
        default:
            logger.warn( `Unknown job name: ${ job.name }` );
            break;
    }
}, {
    connection: {
        url: connection.url
    }, concurrency: 5
} );



firstWorker.on( "completed", ( job ) =>
{
    logger.info( `Email job completed: ${ job.id }` );

} )
firstWorker.on( "failed", ( job, err ) =>
{
    if ( process.env.NODE_ENV === "production" )
    {
        logger.error( { error: err }, `Email job failed: ${ job?.id }` );
    } else
    {
        logger.error(
            { ...errorDetails( err, true ), jobId: job?.id, queue: QUEUE_NAME },
            `Email job failed: ${ job?.id }`,
        );
    }

} )

secondWorker.on( "completed", ( job ) =>
{
    logger.info( `Notification job completed: ${ job.id }` );
} )
secondWorker.on( "failed", ( job, err ) =>
{
    if ( process.env.NODE_ENV === "production" )
    {
        logger.error( { error: err }, `Notification job failed: ${ job?.id }` );
    } else
    {
        logger.error(
            { ...errorDetails( err, true ), jobId: job?.id, queue: SECOND_QUEUE_NAME },
            `Notification job failed: ${ job?.id }`,
        );
    }
} )
