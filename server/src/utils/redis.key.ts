


const registerKey = ( email: string ) =>
{
    return `register-key:${ email }`
}

const registerCooldownKey = ( email: string ) =>
{
    return `register-cooldown:${ email }`
}

const otpKey = ( email: string ) =>
{
    return `otp-key:${ email }`
}

const otpCooldownKey = ( email: string ) =>
{
    return `otp-cooldown:${ email }`
}

const resetTokenKey = ( email: string ) =>
{
    return `reset-token:${ email }`
}
const resetTokenCooldownKey = ( email: string ) =>
{
    return `reset-token-cooldown:${ email }`
}
const profileKey = ( userId: string ) =>
{
    return `profile-data:${ userId }`
}





const getUserAddressesKey = ( userId: string ) =>
{
    return `user-addresses:${ userId }`
}
const userProfileCacheKey = ( userId: string ) =>
{
    return `user-profile:${ userId }`;
}

const OTP_RESEND_COOLDOWN = 60; // 1 minute
const OTP_EXPIRY = 5 * 60;

const REGISTER_DATA_EXPIRY = 20 * 60;

const PROFILE_DATA_EXPIRY = 5 * 60;

const RESET_TOKEN_EXPIRY = 10 * 60;

export
{
    registerKey,
    registerCooldownKey,
    otpKey,
    resetTokenKey,
    profileKey,
    otpCooldownKey,
    resetTokenCooldownKey,
    OTP_RESEND_COOLDOWN,
    OTP_EXPIRY,
    REGISTER_DATA_EXPIRY,
    PROFILE_DATA_EXPIRY,
    RESET_TOKEN_EXPIRY,
    getUserAddressesKey,
    userProfileCacheKey
}