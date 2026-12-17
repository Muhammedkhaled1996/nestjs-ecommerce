import { Injectable, OnModuleInit } from "@nestjs/common";
import { RedisClientType } from "@redis/client";
import { createClient } from "redis";

@Injectable()
export class CacheService implements OnModuleInit {
  private readonly client: RedisClientType;
  constructor() {
    this.client = createClient({ url: process.env.REDIS_URI });
  }

  async connect() {
    try {
      await this.client.connect();
      console.log(`Redis Connect Successfully 👌`);
    } catch (error) {
      console.log(`Failed to stablish Redis connection ❌`);
    }
  }

  async set({ key, value, ttl = undefined }: { key: string; value: any; ttl?: number | undefined }) {
    if (typeof value == "object") {
      value = JSON.stringify(value);
    }
    return this.client.set(key, value, { ...(ttl ? { EX: ttl } : {}) });
  }

  async get({ key }: { key: string }) {
    let value = await this.client.get(key);
    try {
      return JSON.parse(value as string);
    } catch (error) {
      return value;
    }
  }

  async exists({ key }: { key: string }) {
    return await this.client.exists(key);
  }

  async update({ key, value, ttl = undefined }: { key: string; value: any; ttl?: number }) {
    if (!(await this.client.exists(key))) {
      return 0;
    }
    return await this.set({ key, value, ttl });
  }

  async del({ key }: { key: string[] | string }) {
    return await this.client.del(key);
  }

  async keys({ prefix }: { prefix: string }) {
    return await this.client.keys(`${prefix}*`);
  }

  async ttl({ key }: { key: string }) {
    return this.client.ttl(key);
  }

  async expire({ key, ttl }: { key: string; ttl: number }) {
    return this.client.expire(key, ttl);
  }

  async incrementBy({ key, count = 1 }: { key: string; count?: number }) {
    return this.client.incrBy(key, count);
  }

  async decrementBy({ key, count = 1 }: { key: string; count?: number }) {
    return this.client.decrBy(key, count);
  }

  key(userId: string) {
    return `user:FCM:${userId}`;
  }

  async sAdd({ key, value }: { key: string; value: string }) {
    return await this.client.sAdd(key, value);
  }

  async sRem({ key, value }: { key: string; value: string }) {
    return await this.client.sRem(key, value);
  }

  async sMembers({ key }: { key: string }) {
    return await this.client.sMembers(key);
  }

  async sCard({ key }: { key: string }) {
    return await this.client.sCard(key);
  }

  async onModuleInit() {
    await this.client.connect();
    console.log('Redis Connected Successfully ❤️');
  }

  async onModuleDestroy() {
    if (this.client.isOpen) {
      await this.client.quit();
    }
  }
}


