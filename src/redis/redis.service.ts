// src/redis/redis.service.ts
import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit {
  private client: Redis | null = null;
  private readonly logger = new Logger(RedisService.name);

  async onModuleInit() {
    try {
      this.client = new Redis({
        host: process.env.REDIS_HOST || 'localhost',
        port: Number(process.env.REDIS_PORT) || 6379,
        lazyConnect: true,           // ← don't connect immediately
        maxRetriesPerRequest: 0,     // ← don't retry failed commands
        retryStrategy: () => null,   // ← disable auto-reconnect ✅
      });

      // Try connecting once manually
      await this.client.connect();

      this.client.on('error', (err) => {
        this.logger.warn(`Redis error: ${err.message} — falling back to DB`);
        this.client = null;          // ← stop using Redis
      });

      this.logger.log('Redis connected ✅');

    } catch (err) {
      this.logger.warn('Redis unavailable — falling back to DB');
      this.client = null;            // ← app still works without Redis
    }
  }

  async get(key: string): Promise<string | null> {
    if (!this.client) return null;
    try { return await this.client.get(key); }
    catch { return null; }
  }

  async set(key: string, value: string, ttl = 300): Promise<void> {
    if (!this.client) return;
    try { await this.client.set(key, value, 'EX', ttl); }
    catch { }
  }

  async del(...keys: string[]): Promise<void> {
    if (!this.client) return;
    try { await this.client.del(...keys); }
    catch { }
  }

  async flushPattern(pattern: string): Promise<void> {
    if (!this.client) return;
    try {
      const keys = await this.client.keys(pattern);
      if (keys.length) await this.client.del(...keys);
    } catch { }
  }
}