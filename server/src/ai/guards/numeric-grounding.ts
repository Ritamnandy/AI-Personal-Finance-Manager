import {
    AIMessage,
    HumanMessage,
    ToolMessage,
    type BaseMessage,
} from "@langchain/core/messages";
const BENGALI_DIGITS = "0123456789";
const NUMBERS = /\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|\d+(?:\.\d+)?/g;
const ascii = (value: string) =>
    value.replace(/[0-9]/g, (digit) => String(BENGALI_DIGITS.indexOf(digit)));
const contentText = (message: BaseMessage) =>
    typeof message.content === "string"
        ? message.content
        : JSON.stringify(message.content);
export const numbersIn = (value: string) =>
    (ascii(value).match(NUMBERS) ?? []).map((number) =>
        number.replace(/,/g, ""),
    );
export function groundedNumbers(messages: BaseMessage[], now = new Date()) {
    const values = new Set<string>();
    const add = (text: string) =>
        numbersIn(text).forEach((number) => values.add(number));
    for (const message of messages) {
        if (message instanceof ToolMessage || message instanceof HumanMessage)
            add(contentText(message));
        if (message instanceof AIMessage)
            for (const call of message.tool_calls ?? [])
                add(JSON.stringify(call.args));
    }
    [now.getFullYear(), now.getMonth() + 1, now.getDate()].forEach((value) =>
        values.add(String(value)),
    );
    return values;
}
export function ungroundedNumbers(answer: string, grounded: Set<string>) {
    return [...new Set(numbersIn(answer))].filter(
        (value) =>
            !grounded.has(value) && (value.includes(".") || value.length > 2),
    );
}
