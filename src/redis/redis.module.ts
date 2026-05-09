// src/redis/redis.module.ts
import { Global, Module } from '@nestjs/common';
import { RedisService } from './redis.service';

@Global()   // ← Global so you don't need to import RedisModule everywhere
@Module({
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisModule {}