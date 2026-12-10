const CONFIRM_CODE = /CONFIRM\s+[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi;

/** Confirmation codes must never be replayed to the model. */
export const redactConfirmCodes = ( text: string ): string => text.replace( CONFIRM_CODE, "CONFIRM [code]" );
