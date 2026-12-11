export type RuntimeContextOptions = {
    timezone?: string;
    baseCurrency?: string;
    now?: Date;
};
export function runtimeContext(options: RuntimeContextOptions = {}) {
    const timezone =
        options.timezone ?? process.env.AI_DEFAULT_TIMEZONE ?? "Asia/Kolkata";
    const now = options.now ?? new Date();
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(now);
    const value = (type: string) =>
        parts.find((part) => part.type === type)?.value ?? "00";
    const today = `${value("year")}-${value("month")}-${value("day")}`;
    const currency =
        options.baseCurrency ?? process.env.AI_BASE_CURRENCY ?? "INR";
    return `## Runtime context\n- Today: ${today} (${timezone}). Current month: ${today.slice(0, 7)}.\n- User base currency: ${currency}.\n- Resolve relative dates from Today.`;
}
