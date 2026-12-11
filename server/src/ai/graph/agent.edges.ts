import { END } from "@langchain/langgraph";
import { toolsCondition } from "@langchain/langgraph/prebuilt";
const verifyEnabled = () => process.env.AI_VERIFY_ENABLED !== "false";

export const routeAfterAgent = (state: Parameters<typeof toolsCondition>[0]) =>
    toolsCondition(state) === "tools"
        ? "tools"
        : verifyEnabled()
          ? "verify"
          : END;
