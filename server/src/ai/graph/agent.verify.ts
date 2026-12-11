import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { END } from "@langchain/langgraph";
import { logger } from "../../observability/logger.js";
import type { AgentStateType } from "./agent.state.js";
import {
    groundedNumbers,
    ungroundedNumbers,
} from "../guards/numeric-grounding.js";

export const SERVER_CHECK_MARK = "[server-check]";
const MAX_ATTEMPTS = 1;
const isServerCheck = (value: unknown) =>
    typeof value === "string" && value.startsWith(SERVER_CHECK_MARK);
export const verifyNode = async (state: AgentStateType) => {
    const last = state.messages.at(-1);
    if (!(last instanceof AIMessage) || typeof last.content !== "string")
        return {};
    const pool = state.messages.filter(
        (message) => !isServerCheck(message.content),
    );
    const bad = ungroundedNumbers(last.content, groundedNumbers(pool));
    if (bad.length === 0) return {};
    const attempts = state.verifyAttempts ?? 0;
    logger.warn(
        {
            userId: state.userId,
            conversationId: state.conversationId,
            ungroundedCount: bad.length,
            attempts,
        },
        "Answer failed numeric grounding",
    );
    if (attempts >= MAX_ATTEMPTS)
        return {
            messages: [
                new AIMessage(
                    "I couldn't verify some figures against your data, so I'm not showing them. Please try again with a specific month or account.",
                ),
            ],
            verifyAttempts: attempts + 1,
        };
    return {
        messages: [
            new HumanMessage(
                `${SERVER_CHECK_MARK} These figures are not in a tool result: ${bad.join(", ")}. Re-answer using tool-returned figures only, or call the right tool.`,
            ),
        ],
        verifyAttempts: attempts + 1,
    };
};
export const routeAfterVerify = (state: AgentStateType) =>
    isServerCheck(state.messages.at(-1)?.content) ? "agent" : END;
