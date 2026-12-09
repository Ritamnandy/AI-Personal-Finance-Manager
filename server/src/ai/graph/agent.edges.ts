import { END } from "@langchain/langgraph";
import { toolsCondition } from "@langchain/langgraph/prebuilt";
export const routeAfterAgent = (state: Parameters<typeof toolsCondition>[0]) => toolsCondition(state) === "tools" ? "tools" : END;
