
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";

import { env } from "./env.config.js";


const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined;
};

// Create PostgreSQL connection adapter.
const adapter = new PrismaPg( {
    connectionString: env.DATABASE_URL,

    max: env.DB_POOL_MAX,

    connectionTimeoutMillis:
        env.DB_CONNECTION_TIMEOUT_MS,

    idleTimeoutMillis:
        env.DB_IDLE_TIMEOUT_MS,
} );

// Reuse existing Prisma Client if available.
export const prisma =
    globalForPrisma.prisma ??
    new PrismaClient( {
        adapter,
    } );

// Cache Prisma Client during development.
if ( env.NODE_ENV !== "production" )
{
    globalForPrisma.prisma = prisma;
}
