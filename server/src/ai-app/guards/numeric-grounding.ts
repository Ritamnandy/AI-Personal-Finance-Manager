import { AIMessage, HumanMessage, ToolMessage, type BaseMessage } from "@langchain/core/messages";

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
// Grouped (1,234.50 and Indian 1,25,000.50) first, then plain numbers.
const NUM = /\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|\d+(?:\.\d+)?/g;

const toAscii = ( s: string ) => s.replace( /[০-৯]/g, ( d ) => String( BN_DIGITS.indexOf( d ) ) );
const textOf = ( c: BaseMessage[ "content" ] ) => ( typeof c === "string" ? c : JSON.stringify( c ) );

/** Extract numbers as normalised strings (commas removed, Bengali digits converted). */
export const numbersIn = ( text: string ): string[] =>
    ( toAscii( text ).match( NUM ) ?? [] ).map( ( n ) => n.replace( /,/g, "" ) );

/**
 * Numbers an answer may legitimately contain:
 *  - anything a tool returned,
 *  - anything the user wrote,
 *  - arguments the model passed to tools (already schema-validated),
 *  - today's year / month / day.
 */
export function groundedNumbers ( messages: BaseMessage[], now = new Date() ): Set<string>
{
    const set = new Set<string>();
    const add = ( text: string ) => numbersIn( text ).forEach( ( n ) => set.add( n ) );
    for ( const m of messages )
    {
        if ( m instanceof ToolMessage || m instanceof HumanMessage ) add( textOf( m.content ) );
        if ( m instanceof AIMessage ) for ( const call of m.tool_calls ?? [] ) add( JSON.stringify( call.args ) );
    }
    [ now.getFullYear(), now.getMonth() + 1, now.getDate() ].forEach( ( n ) => set.add( String( n ) ) );
    return set;
}

/** Whole numbers of 1-2 digits (list numbers, "3 items") are ignored to avoid noisy false positives. */
export function ungroundedNumbers ( answer: string, grounded: Set<string> ): string[]
{
    return [ ...new Set( numbersIn( answer ) ) ].filter(
        ( n ) => !grounded.has( n ) && ( n.includes( "." ) || n.length > 2 ),
    );
}
