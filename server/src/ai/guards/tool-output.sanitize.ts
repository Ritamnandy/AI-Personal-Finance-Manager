const CONFIRM_IN_DATA =
    /CONFIRM[\s:=]+[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS =
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g;
export function sanitizeToolText(text: string) {
    const cleaned = text
        .replace(CONTROL_CHARS, "")
        .replace(CONFIRM_IN_DATA, "[confirm-code removed]");
    return cleaned.length > 12_000
        ? `${cleaned.slice(0, 12_000)}…[truncated]`
        : cleaned;
}
