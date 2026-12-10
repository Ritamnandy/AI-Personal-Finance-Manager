import { END, START, StateGraph } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { AIMessage, ToolMessage } from "@langchain/core/messages";
import type { BaseMessage } from "@langchain/core/messages";
import type { PendingAction } from "../actions.types.js";
import { createAgentComponents } from "./agent.nodes.js";
import { AgentState } from "./agent.state.js";
import { routeAfterAgent } from "./agent.edges.js";
import { verifyNode, routeAfterVerify } from "./agent.verify.js";
import { sanitizeToolText } from "../guards/tool-output.sanitize.js";
import { metrics } from "../../observability/metrics.js";

export const createFinanceGraph = ( userId: string, pending: PendingAction[] ) =>
{
    const { tools, agentNode } = createAgentComponents( userId, pending );
    const runner = new ToolNode( tools );
    const toolNode = async ( state: typeof AgentState.State ) =>
    {
        const last = state.messages.at( -1 );
        const calls = last instanceof AIMessage ? last.tool_calls ?? [] : [];
        const output = await runner.invoke( state );
        const messages = output.messages as BaseMessage[];
        const failures = messages.filter( ( m ) => m instanceof ToolMessage && m.status === "error" ).length;
        for ( let index = 0; index < calls.length; index++ ) metrics.tool( index < failures );

        // Tool output is data: neutralise anything that could pose as a confirmation or hide in control chars.
        const sanitized = messages.map( ( m ) =>
            m instanceof ToolMessage && typeof m.content === "string"
                ? new ToolMessage( { content: sanitizeToolText( m.content ), tool_call_id: m.tool_call_id, ...( m.name ? { name: m.name } : {} ), ...( m.status ? { status: m.status } : {} ) } )
                : m );
        return { ...output, messages: sanitized };
    };
    return new StateGraph( AgentState )
        .addNode( "agent", agentNode )
        .addNode( "tools", toolNode )
        .addNode( "verify", verifyNode )
        .addEdge( START, "agent" )
        .addConditionalEdges( "agent", routeAfterAgent, [ "tools", "verify", END ] )
        .addConditionalEdges( "verify", routeAfterVerify, [ "agent", END ] )
        .addEdge( "tools", "agent" )
        .compile();
};
