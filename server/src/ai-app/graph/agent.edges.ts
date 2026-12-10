import { END } from "@langchain/langgraph";
import { toolsCondition } from "@langchain/langgraph/prebuilt";

/** Set AI_VERIFY_ENABLED=false to bypass the grounding verifier (kill switch). */
const verifyEnabled = () => process.env.AI_VERIFY_ENABLED !== "false";

export const routeAfterAgent = ( state: Parameters<typeof toolsCondition>[ 0 ] ) =>
    toolsCondition( state ) === "tools" ? "tools" : verifyEnabled() ? "verify" : END;
