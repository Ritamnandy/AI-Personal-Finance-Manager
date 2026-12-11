const MAX_LOG_MESSAGE_LENGTH = 500;
const MAX_LOG_STACK_LENGTH = 8000;
const SENSITIVE_ASSIGNMENT =
    /\b(password|passwd|(?:access|refresh)[_-]?token|token|secret|authorization|cookie|api[_-]?key|database[_-]?url|jwt[_-]?secret|client[_-]?secret)\b(\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi;
const BEARER_CREDENTIAL = /\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi;
const URL_CREDENTIALS = /:\/\/[^:/@\s]+:[^/@\s]+@/g;

function redact(value: string, maxLength = MAX_LOG_MESSAGE_LENGTH) {
    return value
        .replace(BEARER_CREDENTIAL, "Bearer [REDACTED]")
        .replace(SENSITIVE_ASSIGNMENT, "$1$2[REDACTED]")
        .replace(URL_CREDENTIALS, "://[REDACTED]@")
        .slice(0, maxLength);
}

/** Safe error metadata for terminal logs; request bodies are never included. */
export function errorDetails(error: unknown, includeStack = false) {
    const name = error instanceof Error ? error.name : "UnknownError";
    const message = error instanceof Error ? error.message : String(error);
    const stack = error instanceof Error ? error.stack : undefined;

    return {
        errorName: name,
        errorMessage: redact(message),
        ...(includeStack && stack
            ? { stack: redact(stack, MAX_LOG_STACK_LENGTH) }
            : {}),
    };
}
