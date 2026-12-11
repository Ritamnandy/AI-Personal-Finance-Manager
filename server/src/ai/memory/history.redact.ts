const CONFIRM_CODE = /CONFIRM\s+[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi;
export const redactConfirmCodes = (text: string) =>
    text.replace(CONFIRM_CODE, "CONFIRM [code]");
