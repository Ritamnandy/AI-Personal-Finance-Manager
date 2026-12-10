import { Annotation } from "@langchain/langgraph";
import type { BaseMessage } from "@langchain/core/messages";
export const AgentState = Annotation.Root( {
    messages: Annotation<BaseMessage[]>( { reducer: ( current, update ) => current.concat( update ), default: () => [] } ),
    userId: Annotation<string>(),
    conversationId: Annotation<string>(),
    /** How many times the grounding verifier has sent the model back to fix its answer. */
    verifyAttempts: Annotation<number>( { reducer: ( _current, update ) => update, default: () => 0 } ),
} );
export type AgentStateType = typeof AgentState.State;
