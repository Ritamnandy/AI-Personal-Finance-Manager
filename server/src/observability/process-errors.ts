import { errorDetails } from "./error-details.js";
import { logger } from "../utils/logger.js";

/**
 * Logs otherwise unhandled runtime failures in development without recovering
 * from them. Unhandled rejections are rethrown to preserve fatal behavior.
 */
export function installProcessErrorLogging() {
    if (process.env.NODE_ENV === "production") return;

    const escalatedRejections = new Set<unknown>();
    const pendingRejections = new Map<Promise<unknown>, unknown>();

    process.on("uncaughtExceptionMonitor", (error, origin) => {
        if (escalatedRejections.delete(error)) return;
        logger.fatal(
            { origin, ...errorDetails(error, true) },
            "Uncaught process exception",
        );
    });

    process.on("unhandledRejection", (reason, promise) => {
        escalatedRejections.add(reason);
        pendingRejections.set(promise, reason);
        logger.fatal(errorDetails(reason, true), "Unhandled promise rejection");
        setImmediate(() => {
            if (!pendingRejections.has(promise)) return;
            pendingRejections.delete(promise);
            throw reason;
        });
    });

    process.on("rejectionHandled", (promise) => {
        if (!pendingRejections.has(promise)) return;
        const reason = pendingRejections.get(promise);
        pendingRejections.delete(promise);
        escalatedRejections.delete(reason);
    });
}
