import { END, START, StateGraph } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { AIMessage, ToolMessage } from "@langchain/core/messages";
import type { BaseMessage } from "@langchain/core/messages";
import type { PendingAction } from "../actions.types.js";
import { createAgentComponents } from "./agent.nodes.js";
import { AgentState } from "./agent.state.js";
import { routeAfterAgent } from "./agent.edges.js";
import { metrics } from "../../observability/metrics.js";
import { verifyNode, routeAfterVerify } from "./agent.verify.js";
import { sanitizeToolText } from "../guards/tool-output.sanitize.js";

export const createFinanceGraph = (
    userId: string,
    pending: PendingAction[],
    baseCurrency?: string,
) => {
    const { tools, agentNode } = createAgentComponents(
        userId,
        pending,
        baseCurrency,
    );
    const runner = new ToolNode(tools);
    const toolNode = async (state: typeof AgentState.State) => {
        const last = state.messages.at(-1);
        const calls = last instanceof AIMessage ? (last.tool_calls ?? []) : [];
        const output = await runner.invoke(state);
        const failures = (output.messages as BaseMessage[]).filter(
            (message: BaseMessage) =>
                message instanceof ToolMessage && message.status === "error",
        ).length;
        for (let index = 0; index < calls.length; index++)
            metrics.tool(index < failures);
        const sanitized = (output.messages as BaseMessage[]).map((message) =>
            message instanceof ToolMessage &&
            typeof message.content === "string"
                ? new ToolMessage({
                      content: sanitizeToolText(message.content),
                      tool_call_id: message.tool_call_id,
                      ...(message.name ? { name: message.name } : {}),
                      ...(message.status ? { status: message.status } : {}),
                  })
                : message,
        );
        return { ...output, messages: sanitized };
    };
    return new StateGraph(AgentState)
        .addNode("agent", agentNode)
        .addNode("tools", toolNode)
        .addNode("verify", verifyNode)
        .addEdge(START, "agent")
        .addConditionalEdges("agent", routeAfterAgent, ["tools", "verify", END])
        .addConditionalEdges("verify", routeAfterVerify, ["agent", END])
        .addEdge("tools", "agent")
        .compile();
};
