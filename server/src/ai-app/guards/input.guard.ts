/** Pure helpers (no I/O) so they are trivial to unit test. */

const CREDENTIAL_PATTERN =
    /(?:password|passcode|api[_ -]?key|secret|authorization|refresh[_ -]?token)\s*[:=]\s*\S+|\bBearer\s+\S+|\beyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}/i;

export const CONFIRM_EXACT = /^CONFIRM ([0-9a-f-]{36})$/i;
export const CONFIRM_LOOSE = /^CONFIRM\b/i;

/** True if the message looks like it contains a password, API key or token. */
export const containsCredentials = ( message: string ): boolean => CREDENTIAL_PATTERN.test( message );

export type ConfirmationParse =
    | { kind: "none" }
    | { kind: "malformed" }
    | { kind: "valid"; token: string };

export function parseConfirmation ( message: string ): ConfirmationParse
{
    const trimmed = message.trim();
    const exact = CONFIRM_EXACT.exec( trimmed );
    if ( exact ) return { kind: "valid", token: exact[ 1 ]! };
    if ( CONFIRM_LOOSE.test( trimmed ) ) return { kind: "malformed" };
    return { kind: "none" };
}
