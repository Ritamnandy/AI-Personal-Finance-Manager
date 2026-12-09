
import { redis } from "../config/redis.config.js";
import type { ICacheRepository } from "../interfaces/cache.repository.interface.js";

class CacheRepository implements ICacheRepository
{
    async set ( key: string, value: string, ttlSeconds: number ): Promise<void>
    {
        await redis.set( key, value, "EX", ttlSeconds );
    }
    async get ( key: string ): Promise<string | null>
    {
        return await redis.get( key );
    }
    async delete ( key: string ): Promise<number>
    {
        return await redis.del( key );
    }
    async keepAlive ( key: string, ttlSeconds: number ): Promise<void>
    {
        await redis.expire( key, ttlSeconds );
    }
    async setIfNotExists ( key: string, value: string, ttl: number ): Promise<boolean>
    {
        const result = await redis.set( key, value, 'EX', ttl, 'NX' );
        return result === 'OK';
    }
    async ttl ( key: string ): Promise<number>
    {
        return await redis.ttl( key );
    }
    async incr ( key: string, ttl: number ): Promise<number>
    {
        const result = await redis.incr( key );
        if ( result === 1 ) await redis.expire( key, ttl );
        return result;
    }
    async getAndDelete ( key: string ): Promise<string | null>
    {
        const result = await redis.get( key );
        await redis.del( key );
        return result;
    }
}


export const cacheRepository = new CacheRepository();