
import crypto from "node:crypto";
import bcrypt from "bcrypt"


const QUEUE_NAME = 'EmailQueue'
const SECOND_QUEUE_NAME = 'NotificationQueue'
const WellComeMail = 'WellComeMail'
const VerifyEmailMail = 'VerifyEmailMail'
const ResetPasswordMail = 'ResetPasswordMail'
const PasswordChangedMail = 'PasswordChangedMail'


const hashPassword = async ( password: string ) =>
{
    return await bcrypt.hash( password, 10 )
}

const comparePassword = async ( { password, hashedPassword }: { password: string, hashedPassword: string } ) =>
{
    return await bcrypt.compare( password, hashedPassword )
}

const generateOtp = (): string =>
{
    return crypto.randomInt( 100_000, 1_000_000 ).toString();
};


const safeEqual = ( aValue: string, bValue: string ) =>
{
    const aBuf = Buffer.from( aValue, "hex" );
    const bBuf = Buffer.from( bValue, "hex" );
    return aBuf.length === bBuf.length && crypto.timingSafeEqual( aBuf, bBuf );
}



const createHashData = ( value: string ) =>
{
    return crypto.createHash( 'sha256' ).update( value ).digest( 'hex' )
}

const createRowToken = () =>
{
    return crypto.randomBytes( 64 ).toString( "hex" )
}



export
{
    QUEUE_NAME,
    SECOND_QUEUE_NAME,
    WellComeMail,
    VerifyEmailMail,
    ResetPasswordMail,
    PasswordChangedMail,
    generateOtp,
    safeEqual,
    createHashData,
    createRowToken,
    hashPassword,
    comparePassword,
};