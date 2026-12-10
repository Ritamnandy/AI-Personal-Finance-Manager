import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { END } from "@langchain/langgraph";
import { logger } from "../../observability/logger.js";
import type { AgentStateType } from "./agent.state.js";
import { groundedNumbers, ungroundedNumbers } from "../guards/numeric-grounding.js";

export const SERVER_CHECK_MARK = "[server-check]";
const MAX_ATTEMPTS = 1;

const isServerCheck = ( content: unknown ) => typeof content === "string" && content.startsWith( SERVER_CHECK_MARK );

/**
 * Final-answer guard. Every figure in the answer must appear in a tool result, the user's own
 * message, or a tool argument. Otherwise the model gets one chance to fix it, then a safe fallback.
 */
export const verifyNode = async ( state: AgentStateType ) =>
{
    const last = state.messages.at( -1 );
    if ( !( last instanceof AIMessage ) || typeof last.content !== "string" ) return {};

    const pool = state.messages.filter( ( m ) => !isServerCheck( m.content ) );
    const bad = ungroundedNumbers( last.content, groundedNumbers( pool ) );
    if ( bad.length === 0 ) return {};

    const attempts = state.verifyAttempts ?? 0;
    logger.warn( { userId: state.userId, conversationId: state.conversationId, ungrounded: bad.length, attempts }, "Answer failed numeric grounding" );

    if ( attempts >= MAX_ATTEMPTS )
    {
        return {
            messages: [ new AIMessage( "I couldn't verify some of the figures against your data, so I'm not showing them. Please try again, or ask for a specific month or account." ) ],
            verifyAttempts: attempts + 1,
        };
    }
    return {
        messages: [ new HumanMessage( `${ SERVER_CHECK_MARK } These figures are not in any tool result: ${ bad.join( ", " ) }. Re-answer using only tool-returned figures, or call the right tool.` ) ],
        verifyAttempts: attempts + 1,
    };
};

export const routeAfterVerify = ( state: AgentStateType ) =>
    isServerCheck( state.messages.at( -1 )?.content ) ? "agent" : END;
