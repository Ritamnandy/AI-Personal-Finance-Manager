import type { JobsOptions } from "bullmq";


export const EMAIL_RETRY_OPTIONS: Pick<JobsOptions, "attempts" | "backoff"> = {
    attempts: 3,
    backoff: {
        type: "exponential",
        delay: 5000,
    },
};