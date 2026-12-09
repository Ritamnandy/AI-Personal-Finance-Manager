import { randomUUID } from "node:crypto";
import { AIMessage, HumanMessage, type BaseMessage } from "@langchain/core/messages";
import { createFinanceGraph } from "./graph/agent.graph.js";
import { MemoryService } from "./memory/memory.service.js";
import type { PendingAction, StoredPendingAction } from "./actions.types.js";
import { transactionService } from "../services/transaction/transaction.service.js";
import { budgetService } from "../services/budget/budget.service.js";
import { transactionValidation } from "../validators/transaction.validate.js";
import { budgetValidation } from "../validators/budget.validate.js";
import { metrics } from "../observability/metrics.js";
import { withTrace } from "../observability/tracing.js";
import { logger } from "../observability/logger.js";
import { captureError } from "../observability/error-tracking.js";
import { ApiError } from "../utils/apiError.js";

function contentText(message: BaseMessage | undefined) {
    if (!message) return "I could not produce a response. Please try again.";
    if (typeof message.content === "string") return message.content;
    return message.content.map((part) => typeof part === "string" ? part : "text" in part ? part.text : "").join("");
}

export class AiService {
    constructor(private readonly memory = new MemoryService()) {}

    private async execute(action: PendingAction, userId: string) {
        if (action.userId !== userId) throw ApiError.forbidden("Confirmation does not match the authenticated user");
        switch (action.kind) {
            case "create_transaction": {
                const input = transactionValidation.create.parse(action.args);
                return transactionService.create(userId, input);
            }
            case "update_transaction": {
                const input = transactionValidation.update.parse(action.input);
                return transactionService.update(userId, action.transactionId, input);
            }
            case "delete_transaction":
                await transactionService.delete(userId, action.transactionId);
                return { deleted: true };
            case "create_budget": {
                const input = budgetValidation.create.parse(action.args);
                return budgetService.create(userId, input);
            }
        }
    }

    async chat(userId: string, message: string, conversationId?: string) {
        const started = process.hrtime.bigint();
        return withTrace(conversationId ?? randomUUID(), async () => {
            try {
                if (/(?:password|passcode|api[_ -]?key|secret|authorization|refresh[_ -]?token)\s*[:=]\s*\S+|\bBearer\s+\S+|\beyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}/i.test(message)) {
                    throw ApiError.badRequest("Do not send passwords, access tokens, or API credentials to the finance assistant");
                }
                const context = await this.memory.begin(userId, message, conversationId);
                await this.memory.append(context.id, "USER", message);
                const confirmation = /^CONFIRM ([0-9a-f-]{36})$/i.exec(message.trim());
                if (confirmation) {
                    const action = await this.memory.claim(userId, context.id, confirmation[1]!);
                    if (!action) {
                        const response = "That confirmation is invalid, expired, or already used. No change was made.";
                        await this.memory.append(context.id, "ASSISTANT", response);
                        return { conversationId: context.id, response };
                    }
                    try {
                        const result = await this.execute(action, userId);
                        const response = `Confirmed and completed. Result: ${JSON.stringify(result)}`;
                        await this.memory.append(context.id, "ASSISTANT", response, "action_completed");
                        return { conversationId: context.id, response };
                    } catch (error) {
                        captureError(error, { operation: "ai.confirmed_action" });
                        const response = "I couldn't complete the confirmed action. No sensitive error details are available in chat.";
                        await this.memory.append(context.id, "ASSISTANT", response, "action_failed");
                        return { conversationId: context.id, response };
                    }
                }
                if (/^CONFIRM\b/i.test(message.trim())) {
                    const response = "Confirmation format is invalid. Use the exact `CONFIRM <token>` code from the pending action.";
                    await this.memory.append(context.id, "ASSISTANT", response);
                    return { conversationId: context.id, response };
                }

                const pending: PendingAction[] = [];
                const graph = createFinanceGraph(userId, pending);
                const history = context.history.map((row) => row.role === "USER" ? new HumanMessage(row.content) : new AIMessage(row.content));
                const result = await graph.invoke({ messages: [...history, new HumanMessage(message)], userId, conversationId: context.id }, { recursionLimit: 12 });
                let response = contentText(result.messages.at(-1));
                let metadata: StoredPendingAction | undefined;
                let responseType: string | undefined;
                if (pending.length === 1) {
                    metadata = { ...pending[0]!, token: randomUUID(), expiresAt: new Date(Date.now() + 10 * 60_000).toISOString() };
                    responseType = "confirmation_required";
                    response += `\n\nNo change has been made. This confirmation expires in 10 minutes. To approve this exact action, reply: CONFIRM ${metadata.token}`;
                } else if (pending.length > 1) {
                    response = "I prepared multiple changes, but for safety please request and confirm one change at a time. No changes were made.";
                }
                await this.memory.append(context.id, "ASSISTANT", response, responseType, metadata);
                return { conversationId: context.id, response };
            } catch (error) {
                captureError(error, { operation: "ai.chat" });
                throw error;
            } finally {
                metrics.ai(Number(process.hrtime.bigint() - started) / 1e6);
                logger.info({ userId, conversationId, elapsedMs: Number(process.hrtime.bigint() - started) / 1e6 }, "AI request completed");
            }
        });
    }
}
export const aiService = new AiService();
