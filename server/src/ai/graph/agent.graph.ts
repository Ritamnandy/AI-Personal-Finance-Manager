import { START, StateGraph } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { AIMessage, ToolMessage } from "@langchain/core/messages";
import type { BaseMessage } from "@langchain/core/messages";
import type { PendingAction } from "../actions.types.js";
import { createAgentComponents } from "./agent.nodes.js";
import { AgentState } from "./agent.state.js";
import { routeAfterAgent } from "./agent.edges.js";
import { metrics } from "../../observability/metrics.js";

export const createFinanceGraph = (userId: string, pending: PendingAction[]) => {
    const { tools, agentNode } = createAgentComponents(userId, pending);
    const runner = new ToolNode(tools);
    const toolNode = async (state: typeof AgentState.State) => {
        const last = state.messages.at(-1);
        const calls = last instanceof AIMessage ? last.tool_calls ?? [] : [];
        const output = await runner.invoke(state);
        const failures = (output.messages as BaseMessage[]).filter((message: BaseMessage) => message instanceof ToolMessage && message.status === "error").length;
        for (let index = 0; index < calls.length; index++) metrics.tool(index < failures);
        return output;
    };
    return new StateGraph(AgentState)
        .addNode("agent", agentNode)
        .addNode("tools", toolNode)
        .addEdge(START, "agent")
        .addConditionalEdges("agent", routeAfterAgent)
        .addEdge("tools", "agent")
        .compile();
};
