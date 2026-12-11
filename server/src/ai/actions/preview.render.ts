import type { ActionPreview } from "../actions.types.js";

const FIELDS = [
    "type",
    "amount",
    "date",
    "description",
    "period",
    "startDate",
    "endDate",
    "alertThreshold",
    "accountId",
    "categoryId",
] as const;

const MASKED = new Set<string>(["accountId", "categoryId"]);

const display = (key: string, value: unknown) => {
    const text =
        value instanceof Date
            ? value.toISOString().slice(0, 10)
            : String(value);
    return MASKED.has(key) ? `…${text.slice(-4)}` : text;
};
const lines = (record?: Record<string, unknown>) =>
    record
        ? FIELDS.filter(
              (key) => record[key] !== undefined && record[key] !== null,
          )
              .map((key) => `  - ${key}: ${display(key, record[key])}`)
              .join("\n")
        : "";
export function renderPreview(preview: ActionPreview, token: string) {
    return [
        `**${preview.title}**`,
        preview.before ? `Before:\n${lines(preview.before)}` : "",
        preview.after ? `After:\n${lines(preview.after)}` : "",
        preview.irreversible ? "Deleting may be irreversible." : "",
        "No change has been made. This confirmation expires in 10 minutes.",
        `To approve this exact action, reply: CONFIRM ${token}`,
    ]
        .filter(Boolean)
        .join("\n\n");
}
