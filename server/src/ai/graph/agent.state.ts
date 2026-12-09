import { Annotation } from "@langchain/langgraph";
import type { BaseMessage } from "@langchain/core/messages";
export const AgentState = Annotation.Root({
    messages: Annotation<BaseMessage[]>({ reducer: (current, update) => current.concat(update), default: () => [] }),
    userId: Annotation<string>(),
    conversationId: Annotation<string>(),
});
export type AgentStateType = typeof AgentState.State;
