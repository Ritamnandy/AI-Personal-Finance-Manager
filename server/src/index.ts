import "dotenv/config";
import { logger } from "./utils/logger.js";
import { app } from "./app.js";
import { env } from "./config/env.config.js";
import { seedDefaultCategories } from "./services/category/default-category-seed.service.js";
import { installProcessErrorLogging } from "./observability/process-errors.js";
import { errorDetails } from "./observability/error-details.js";

const PORT = env.PORT || process.env.PORT;
installProcessErrorLogging();

const start = async () =>
{
    await seedDefaultCategories();
    app.listen( PORT, () =>
    {
        logger.info( `Server is running on port ${ PORT }` );
    } );
};

start().catch( ( error ) =>
{
    const details = process.env.NODE_ENV === "production"
        ? { error }
        : errorDetails( error, true );
    logger.error( details, "Failed to seed default categories; server was not started" );
    process.exitCode = 1;
} );
