import Redis from 'ioredis';
import { logger } from '../lib/logger';

// Redis configuration
const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
  lazyConnect: true,
  connectTimeout: 10000,
  commandTimeout: 5000,
  keyPrefix: process.env.REDIS_PREFIX || 'culture_amp:',
  db: parseInt(process.env.REDIS_DB || '0')
};

// Create Redis instance
export const redis = new Redis(redisConfig);

// Redis event handlers
redis.on('connect', () => {
  logger.info('Redis client connected');
});

redis.on('ready', () => {
  logger.info('Redis client ready');
});

redis.on('error', (error) => {
  logger.error('Redis client error:', error);
});

redis.on('close', () => {
  logger.warn('Redis client connection closed');
});

redis.on('reconnecting', () => {
  logger.info('Redis client reconnecting');
});

// Helper functions for common operations
export const redisHelpers = {
  // Cache with TTL
  async setCache(key: string, value: any, ttl: number = 3600): Promise<void> {
    try {
      const serialized = JSON.stringify(value);
      await redis.setex(key, ttl, serialized);
    } catch (error) {
      logger.error('Redis set cache error:', error);
      throw error;
    }
  },

  // Get cached value
  async getCache<T>(key: string): Promise<T | null> {
    try {
      const cached = await redis.get(key);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      logger.error('Redis get cache error:', error);
      return null;
    }
  },

  // Delete cache
  async deleteCache(key: string): Promise<void> {
    try {
      await redis.del(key);
    } catch (error) {
      logger.error('Redis delete cache error:', error);
      throw error;
    }
  },

  // Clear all cache with pattern
  async clearCachePattern(pattern: string): Promise<void> {
    try {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (error) {
      logger.error('Redis clear cache pattern error:', error);
      throw error;
    }
  },

  // Session management
  async setSession(sessionId: string, data: any, ttl: number = 86400): Promise<void> {
    try {
      const key = `session:${sessionId}`;
      await this.setCache(key, data, ttl);
    } catch (error) {
      logger.error('Redis set session error:', error);
      throw error;
    }
  },

  async getSession<T>(sessionId: string): Promise<T | null> {
    try {
      const key = `session:${sessionId}`;
      return await this.getCache<T>(key);
    } catch (error) {
      logger.error('Redis get session error:', error);
      return null;
    }
  },

  async deleteSession(sessionId: string): Promise<void> {
    try {
      const key = `session:${sessionId}`;
      await this.deleteCache(key);
    } catch (error) {
      logger.error('Redis delete session error:', error);
      throw error;
    }
  },

  // Health check
  async healthCheck(): Promise<boolean> {
    try {
      const result = await redis.ping();
      return result === 'PONG';
    } catch (error) {
      logger.error('Redis health check error:', error);
      return false;
    }
  },

  // Get connection info
  getConnectionInfo() {
    return {
      host: redisConfig.host,
      port: redisConfig.port,
      db: redisConfig.db,
      status: redis.status
    };
  }
};

export default redis;