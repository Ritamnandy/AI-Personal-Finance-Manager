
import { Redis } from "ioredis";
import { logger } from "../utils/logger.js";
import { env } from "./env.config.js";

const connection = {
    url: env.REDIS_URL
}

const redis = new Redis( connection.url, {

    maxRetriesPerRequest: 3,
    connectTimeout: 10000,
    retryStrategy ( times )
    {
        return Math.min( times * 500, 5000 );
    },
} );

redis.on( "connect", () =>
{
    logger.info( "Redis connected successfully" );
} );

redis.on( "error", ( error ) =>
{
    logger.error( `Redis Error: ${ error.message }` );
} );




export { redis, connection };
