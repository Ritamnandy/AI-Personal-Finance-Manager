

interface ICacheRepository
{
    set ( key: string, value: string, ttlSeconds: number ): Promise<void>
    get ( key: string ): Promise<string | null>
    delete ( key: string ): Promise<number>
    keepAlive ( key: string, ttlSeconds: number ): Promise<void>
    setIfNotExists ( key: string, value: string, ttl: number ): Promise<boolean>
    ttl ( key: string ): Promise<number>
    incr ( key: string, ttl: number ): Promise<number>
    getAndDelete ( key: string ): Promise<string | null>
    deleteByPattern? ( pattern: string ): Promise<number>
}

export type { ICacheRepository }
