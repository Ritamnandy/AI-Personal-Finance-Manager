const CREDENTIAL_PATTERN =
    /(?:password|passcode|api[_ -]?key|secret|authorization|refresh[_ -]?token)\s*[:=]\s*\S+|\bBearer\s+\S+|\beyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}/i;
export const CONFIRM_EXACT =
    /^CONFIRM ([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;
export const CONFIRM_LOOSE = /^CONFIRM\b/i;
export const containsCredentials = (message: string) =>
    CREDENTIAL_PATTERN.test(message);
export type ConfirmationParse =
    { kind: "none" } | { kind: "malformed" } | { kind: "valid"; token: string };
export function parseConfirmation(message: string): ConfirmationParse {
    const value = message.trim();
    const exact = CONFIRM_EXACT.exec(value);
    if (exact) return { kind: "valid", token: exact[1]! };
    return CONFIRM_LOOSE.test(value) ? { kind: "malformed" } : { kind: "none" };
}
