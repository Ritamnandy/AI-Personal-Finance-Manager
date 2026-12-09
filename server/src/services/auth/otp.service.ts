import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../../config/env.config.js";
import type { ICacheRepository } from "../../interfaces/cache.repository.interface.js";
import { OTP_EXPIRY, OTP_RESEND_COOLDOWN, otpCooldownKey, otpKey, otpAttemptsKey, type OtpPurpose, otpIssueCountKey } from "../../utils/redis.key.js";
import { generateOtp } from "../../constants.js";




const MAX_OTP_ATTEMPTS = 5;
const MAX_ISSUES_PER_HOUR = 5;
const ISSUE_WINDOW_SECONDS = 3600;
const OTP_PATTERN = /^\d{6}$/; // OTP-র দৈর্ঘ্য বদলালে generateOtp-ও বদলাবেন

const hashOtp = ( purpose: OtpPurpose, email: string, otp: string ): string =>
    createHmac( "sha256", env.OTP_HMAC_SECRET )
        .update( `${ purpose }:${ email }:${ otp }` )
        .digest( "hex" );

const safeEqualHash = ( a: string, b: string ): boolean =>
{
    const aBuf = Buffer.from( a, "hex" );
    const bBuf = Buffer.from( b, "hex" );
    return aBuf.length === bBuf.length && timingSafeEqual( aBuf, bBuf );
};

export type OtpIssueResult =
    | { ok: true; otp: string }
    | { ok: false; retryAfterSeconds: number };

export class OtpService
{
    constructor ( private readonly cache: ICacheRepository ) { }

    async issue ( email: string, purpose: OtpPurpose ): Promise<OtpIssueResult>
    {
        const acquired = await this.cache.setIfNotExists(
            otpCooldownKey( purpose, email ), "1", OTP_RESEND_COOLDOWN
        );
        if ( !acquired )
        {
            const ttl = await this.cache.ttl( otpCooldownKey( purpose, email ) );
            return { ok: false, retryAfterSeconds: Math.max( ttl, 1 ) };
        }

        const issued = await this.cache.incr( otpIssueCountKey( purpose, email ), ISSUE_WINDOW_SECONDS );
        if ( issued > MAX_ISSUES_PER_HOUR )
        {
            const ttl = await this.cache.ttl( otpIssueCountKey( purpose, email ) );
            return { ok: false, retryAfterSeconds: Math.max( ttl, 1 ) };
        }

        const otp = generateOtp();
        await Promise.all( [
            this.cache.set( otpKey( purpose, email ), hashOtp( purpose, email, otp ), OTP_EXPIRY ),
            this.cache.delete( otpAttemptsKey( purpose, email ) ),
        ] );
        return { ok: true, otp };
    }

    /**
     * call this function when mail sending fails
     * issue count is not reset intentionally to avoid bypassing the hourly limit
     */
    async revoke ( email: string, purpose: OtpPurpose ): Promise<void>
    {
        await Promise.all( [
            this.cache.delete( otpKey( purpose, email ) ),
            this.cache.delete( otpCooldownKey( purpose, email ) ),
            this.cache.delete( otpAttemptsKey( purpose, email ) ),
        ] );
    }

    async verify ( email: string, submittedOtp: string, purpose: OtpPurpose ): Promise<boolean>
    {
        if ( !OTP_PATTERN.test( submittedOtp ) ) return false;

        const attempts = await this.cache.incr( otpAttemptsKey( purpose, email ), OTP_EXPIRY );
        if ( attempts > MAX_OTP_ATTEMPTS )
        {
            await this.cache.delete( otpKey( purpose, email ) ); // Limit exceeded:Otp deleted
            return false;
        }

        const stored = await this.cache.get( otpKey( purpose, email ) );
        if ( !stored || !safeEqualHash( stored, hashOtp( purpose, email, submittedOtp ) ) ) return false;

        // atomic consume: One request will succeed
        const consumed = await this.cache.getAndDelete( otpKey( purpose, email ) );
        if ( !consumed ) return false;

        await Promise.all( [
            this.cache.delete( otpAttemptsKey( purpose, email ) ),
            this.cache.delete( otpCooldownKey( purpose, email ) ),
            this.cache.delete( otpIssueCountKey( purpose, email ) ),
        ] );
        return true;
    }
}