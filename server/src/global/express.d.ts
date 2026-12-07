import type { Logger } from "pino";

declare global
{
    namespace Express
    {
        interface User
        {
            id?: string;
            email?: string;
            googleId?: string;
            name?: string;
            profileImage?: string;
            isEmailVerified?: boolean;
        }

        interface Request
        {
            requestId?: string;
            log?: Logger;
            user?: { id?: string; email?: string };
        }
    }
}

export { };