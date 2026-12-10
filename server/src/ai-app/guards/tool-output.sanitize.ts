/**
 * Tool output is DATA, never instructions. Free-text fields (descriptions, merchant names, notes)
 * can contain attacker-controlled text, so we neutralise the one string that carries authority
 * in this system (a CONFIRM code) and strip control characters before the model sees it.
 */
const CONFIRM_IN_DATA = /CONFIRM[\s:=]+[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g;
const MAX_CHARS = 12_000;

export function sanitizeToolText ( text: string ): string
{
    const cleaned = text.replace( CONTROL_CHARS, "" ).replace( CONFIRM_IN_DATA, "[confirm-code removed]" );
    return cleaned.length > MAX_CHARS ? `${ cleaned.slice( 0, MAX_CHARS ) }…[truncated]` : cleaned;
}
