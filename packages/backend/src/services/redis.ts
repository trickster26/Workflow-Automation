import { createClient, RedisClientType } from 'redis';
import { logger } from '../config/logger.js';
import { redisConfig } from '../config/redis.js';

class RedisService {
  private client: RedisClientType;
  private isConnected = false;

  constructor() {
    this.client = createClient(redisConfig);
    this.setupEventHandlers();
  }

  private setupEventHandlers() {
    this.client.on('connect', () => {
      logger.info('Redis client connected');
      this.isConnected = true;
    });

    this.client.on('error', (err) => {
      logger.error('Redis client error:', err);
      this.isConnected = false;
    });

    this.client.on('disconnect', () => {
      logger.warn('Redis client disconnected');
      this.isConnected = false;
    });
  }

  async connect(): Promise<void> {
    if (!this.isConnected) {
      await this.client.connect();
    }
  }

  async disconnect(): Promise<void> {
    if (this.isConnected) {
      await this.client.disconnect();
    }
  }

  // Session management
  async setSession(sessionId: string, data: any, ttlSeconds = 86400): Promise<void> {
    try {
      if (!this.isConnected) {
        logger.warn('Redis not connected, skipping session storage');
        return;
      }
      const key = `session:${sessionId}`;
      await this.client.setEx(key, ttlSeconds, JSON.stringify(data));
    } catch (error) {
      logger.error('Failed to set session:', error);
      // Don't throw, just log and continue
    }
  }

  async getSession(sessionId: string): Promise<any | null> {
    try {
      if (!this.isConnected) {
        return null;
      }
      const key = `session:${sessionId}`;
      const data = await this.client.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error('Failed to get session:', error);
      return null;
    }
  }

  async deleteSession(sessionId: string): Promise<void> {
    try {
      if (!this.isConnected) {
        return;
      }
      const key = `session:${sessionId}`;
      await this.client.del(key);
    } catch (error) {
      logger.error('Failed to delete session:', error);
    }
  }

  async extendSession(sessionId: string, ttlSeconds = 86400): Promise<void> {
    try {
      if (!this.isConnected) {
        return;
      }
      const key = `session:${sessionId}`;
      await this.client.expire(key, ttlSeconds);
    } catch (error) {
      logger.error('Failed to extend session:', error);
    }
  }

  // Caching
  async set(key: string, value: any, ttlSeconds?: number): Promise<void> {
    const serializedValue = JSON.stringify(value);
    if (ttlSeconds) {
      await this.client.setEx(key, ttlSeconds, serializedValue);
    } else {
      await this.client.set(key, serializedValue);
    }
  }

  async get(key: string): Promise<any | null> {
    const value = await this.client.get(key);
    return value ? JSON.parse(value) : null;
  }

  async delete(key: string): Promise<void> {
    await this.client.del(key);
  }

  async exists(key: string): Promise<boolean> {
    return (await this.client.exists(key)) === 1;
  }

  // List operations
  async lpush(key: string, values: string[]): Promise<number> {
    return this.client.lPush(key, values);
  }

  async rpop(key: string): Promise<string | null> {
    return this.client.rPop(key);
  }

  async llen(key: string): Promise<number> {
    return this.client.lLen(key);
  }

  // Set operations
  async sadd(key: string, members: string[]): Promise<number> {
    return this.client.sAdd(key, members);
  }

  async smembers(key: string): Promise<string[]> {
    return this.client.sMembers(key);
  }

  async srem(key: string, members: string[]): Promise<number> {
    return this.client.sRem(key, members);
  }

  // Hash operations
  async hset(key: string, field: string, value: string): Promise<number> {
    return this.client.hSet(key, field, value);
  }

  async hget(key: string, field: string): Promise<string | undefined> {
    return this.client.hGet(key, field);
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    return this.client.hGetAll(key);
  }

  async hdel(key: string, fields: string[]): Promise<number> {
    return this.client.hDel(key, fields);
  }

  // Workflow execution queue
  async addExecutionJob(jobId: string, jobData: any): Promise<void> {
    const key = 'execution-queue';
    const job = JSON.stringify({ id: jobId, data: jobData, createdAt: new Date().toISOString() });
    await this.lpush(key, [job]);
  }

  async getNextExecutionJob(): Promise<{ id: string; data: any; createdAt: string } | null> {
    const key = 'execution-queue';
    const job = await this.rpop(key);
    return job ? JSON.parse(job) : null;
  }

  async getExecutionQueueLength(): Promise<number> {
    const key = 'execution-queue';
    return this.llen(key);
  }

  // Rate limiting
  async incrementRequestCount(key: string, windowSeconds: number): Promise<number> {
    const multi = this.client.multi();
    multi.incr(key);
    multi.expire(key, windowSeconds);
    const results = await multi.exec();
    return results[0] as number;
  }

  // Lock mechanism
  async acquireLock(key: string, ttlSeconds = 30): Promise<boolean> {
    const lockKey = `lock:${key}`;
    const result = await this.client.set(lockKey, '1', {
      EX: ttlSeconds,
      NX: true,
    });
    return result === 'OK';
  }

  async releaseLock(key: string): Promise<void> {
    const lockKey = `lock:${key}`;
    await this.delete(lockKey);
  }

  // Workflow status tracking
  async setWorkflowStatus(workflowId: string, executionId: string, status: string): Promise<void> {
    const key = `workflow:${workflowId}:status`;
    await this.hset(key, 'status', status);
    await this.hset(key, 'executionId', executionId);
    await this.hset(key, 'updatedAt', new Date().toISOString());
  }

  async getWorkflowStatus(workflowId: string): Promise<{ status: string; executionId: string; updatedAt: string } | null> {
    const key = `workflow:${workflowId}:status`;
    const result = await this.hgetall(key);
    if (Object.keys(result).length === 0) {
      return null;
    }
    return result as { status: string; executionId: string; updatedAt: string };
  }

  // Active connections tracking
  async addActiveConnection(userId: string, connectionId: string): Promise<void> {
    const key = `active-connections:${userId}`;
    await this.sadd(key, [connectionId]);
  }

  async removeActiveConnection(userId: string, connectionId: string): Promise<void> {
    const key = `active-connections:${userId}`;
    await this.srem(key, [connectionId]);
  }

  async getActiveConnections(userId: string): Promise<string[]> {
    const key = `active-connections:${userId}`;
    return this.smembers(key);
  }

  getClient(): RedisClientType {
    return this.client;
  }
}

export const redisService = new RedisService();