import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage } from "@langchain/core/messages";
import { env } from "../../config/env.config.js";
import { logger } from "../../utils/logger.js";
import { metrics } from "../../observability/metrics.js";
import { currentTrace } from "../../observability/tracing.js";
import { systemPrompt } from "../prompts/system.prompt.js";
import { financePrompt } from "../prompts/finance.prompt.js";
import { toolPrompt } from "../prompts/tool.prompt.js";
import { runtimeContext } from "../prompts/context.prompt.js";
import { accountTools } from "../tools/account.tools.js";
import { transactionTools } from "../tools/transaction.tools.js";
import { budgetTools } from "../tools/budget.tools.js";
import { analyticsTools } from "../tools/analytics.tools.js";
import { reportTools } from "../tools/report.tools.js";
import { categoryTools } from "../tools/category.tools.js";
import type { PendingAction } from "../actions.types.js";
import type { AgentStateType } from "./agent.state.js";

export const createAgentComponents = (
    userId: string,
    pending: PendingAction[],
    baseCurrency?: string,
) => {
    const tools = [
        ...accountTools(userId),
        ...categoryTools(userId),
        ...transactionTools(userId, pending),
        ...budgetTools(userId, pending),
        ...analyticsTools(userId),
        ...reportTools(userId),
    ];
    const model = new ChatOpenAI({
        apiKey: env.GROQ_API_KEY,
        model: "openai/gpt-oss-20b",
        configuration: {
            baseURL: "https://api.groq.com/openai/v1",
        },
        temperature: 0.7,
    }).bindTools(tools);
    const agentNode = async (state: AgentStateType) => {
        const history = state.messages.filter(
            (message) => !(message instanceof SystemMessage),
        );
        const messages = [
            new SystemMessage(
                `${systemPrompt}\n${financePrompt}\n${toolPrompt}\n${runtimeContext(baseCurrency ? { baseCurrency } : {})}`,
            ),
            ...history,
        ];
        const response = await model.invoke(messages);
        const usage = (
            response as unknown as {
                usage_metadata?: {
                    input_tokens?: number;
                    output_tokens?: number;
                };
            }
        ).usage_metadata;
        metrics.modelTokens(
            usage?.input_tokens ?? 0,
            usage?.output_tokens ?? 0,
        );
        logger.info(
            {
                userId,
                conversationId: state.conversationId,
                traceId: currentTrace()?.traceId,
                toolCalls: response.tool_calls?.map((call) => call.name) ?? [],
            },
            "Finance agent model step completed",
        );
        return { messages: [response] };
    };
    return { tools, agentNode };
};
