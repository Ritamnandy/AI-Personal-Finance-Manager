import "dotenv/config";
import { logger } from "./utils/logger.js";
import { app } from "./app.js";
import { env } from "./config/env.config.js";
import { seedDefaultCategories } from "./services/category/default-category-seed.service.js";

const PORT = env.PORT || process.env.PORT;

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
    logger.error( { error }, "Failed to seed default categories; server was not started" );
    process.exitCode = 1;
} );
