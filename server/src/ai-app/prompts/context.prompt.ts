export type RuntimeContextOptions = { timezone?: string; baseCurrency?: string; now?: Date };

/**
 * Gives the model the facts it needs to resolve "this month" / "last month".
 * TODO: pass the signed-in user's profile timezone and base currency instead of env defaults.
 */
export function runtimeContext ( options: RuntimeContextOptions = {} ): string
{
    const timezone = options.timezone ?? process.env.AI_DEFAULT_TIMEZONE ?? "Asia/Kolkata";
    const baseCurrency = options.baseCurrency ?? process.env.AI_BASE_CURRENCY ?? "INR";
    const today = ( options.now ?? new Date() ).toLocaleDateString( "en-CA", { timeZone: timezone } ); // YYYY-MM-DD
    return `## Runtime context\n- Today: ${ today } (${ timezone }). Current month: ${ today.slice( 0, 7 ) }.\n- Base currency: ${ baseCurrency }.\n- Resolve relative dates ("this month", "last month", "yesterday") from Today.`;
}
