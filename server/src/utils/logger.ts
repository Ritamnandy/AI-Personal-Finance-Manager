

import pino from "pino";
import pretty from "pino-pretty";
import fs from "node:fs";
import path from "node:path";

const isProduction = process.env.NODE_ENV === "production";
const logDir = path.resolve( process.cwd(), "logs" );

const baseOptions: pino.LoggerOptions = {
    level: process.env.LOG_LEVEL ?? ( isProduction ? "info" : "debug" ),
    timestamp: pino.stdTimeFunctions.isoTime,
};

function createLogger (): pino.Logger
{
    // DEVELOPMENT: pretty, colored logs in the terminal only
    if ( !isProduction )
    {
        return pino(
            baseOptions,
            pretty( {
                colorize: true,
                translateTime: "SYS:HH:MM:ss",
                ignore: "pid,hostname",
            } )
        );
    }

    // PRODUCTION: everything goes to the logs/ folder (no terminal output)
    fs.mkdirSync( logDir, { recursive: true } );

    return pino(
        baseOptions,
        pino.multistream( [
            // all logs (info and above)
            {
                level: "info",
                stream: pino.destination( {
                    dest: path.join( logDir, "app.log" ),
                    sync: false,
                } ),
            },
            // errors only (error and above)
            {
                level: "error",
                stream: pino.destination( {
                    dest: path.join( logDir, "error.log" ),
                    sync: false,
                } ),
            },
        ] )
    );
}

export const logger = createLogger();