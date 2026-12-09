import "dotenv/config";
import { logger } from "./utils/logger.js";
import { app } from "./app.js";
import { env } from "./config/env.config.js";

const PORT = process.env.PORT || env.PORT;

app.listen( PORT, () =>
{
    logger.info( `Server is running on port ${ PORT }` );
} );