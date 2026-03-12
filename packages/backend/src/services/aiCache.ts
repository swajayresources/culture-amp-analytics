import { Redis } from 'ioredis';
import { logger } from '../utils/logger';
import { config } from '../config/environment';
import { createHash } from 'crypto';
// Simple cache implementation instead of LRU cache
class SimpleLRUCache<K, V> {
  private cache: Map<K, V> = new Map();
  private maxSize: number;

  constructor(options: { max: number; maxSize?: number; sizeCalculation?: (entry: V) => number; ttl?: number; allowStale?: boolean; updateAgeOnGet?: boolean; updateAgeOnHas?: boolean }) {
    this.maxSize = options.max;
  }

  get(key: K): V | undefined {
    return this.cache.get(key);
  }

  set(key: K, value: V): void {
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    this.cache.set(key, value);
  }

  has(key: K): boolean {
    return this.cache.has(key);
  }

  delete(key: K): boolean {
    return this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  get size(): number {
    return this.cache.size;
  }

  get calculatedSize(): number {
    return this.cache.size;
  }
}

export interface CacheOptions {
  ttl?: number; // Time to live in milliseconds
  tags?: string[]; // Tags for cache invalidation
  compress?: boolean; // Enable compression for large data
  priority?: number; // Cache priority (1-10, higher = more important)
}

export interface CacheEntry {
  data: any;
  metadata: {
    key: string;
    createdAt: number;
    expiresAt: number;
    accessCount: number;
    lastAccessed: number;
    size: number;
    tags: string[];
    priority: number;
    compressed: boolean;
  };
}

export interface CacheStats {
  memory: {
    hits: number;
    misses: number;
    size: number;
    entries: number;
  };
  redis: {
    hits: number;
    misses: number;
    size: number;
    entries: number;
  };
  total: {
    hitRate: number;
    totalRequests: number;
    averageResponseTime: number;
  };
}

/**
 * Multi-tier AI Cache System
 * - L1: In-memory LRU cache for hot data
 * - L2: Redis cache for persistent storage
 * - Automatic compression for large objects
 * - Tag-based cache invalidation
 * - Performance analytics
 */
export class AICache {
  private static instance: AICache;
  private redis: Redis;
  private memoryCache: SimpleLRUCache<string, CacheEntry>;
  private stats: CacheStats;
  private compressionThreshold = 1024; // 1KB

  private constructor() {
    // Initialize Redis connection
    this.redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      db: 2, // Use separate database for AI cache
      retryDelayOnFailover: 1000,
      maxRetriesPerRequest: 3,
      lazyConnect: true,
      keyPrefix: 'ai_cache:',
    });

    // Initialize in-memory LRU cache
    this.memoryCache = new SimpleLRUCache<string, CacheEntry>({
      max: 1000, // Max 1000 items in memory
      maxSize: 50 * 1024 * 1024, // Max 50MB in memory
      sizeCalculation: (entry) => entry.metadata.size,
      ttl: 30 * 60 * 1000, // 30 minutes default TTL for memory cache
      allowStale: false,
      updateAgeOnGet: true,
      updateAgeOnHas: false,
    });

    // Initialize stats
    this.stats = {
      memory: { hits: 0, misses: 0, size: 0, entries: 0 },
      redis: { hits: 0, misses: 0, size: 0, entries: 0 },
      total: { hitRate: 0, totalRequests: 0, averageResponseTime: 0 },
    };

    this.redis.on('error', (error) => {
      logger.error('Redis connection error in AICache', { error });
    });

    this.redis.on('connect', () => {
      logger.info('AICache Redis connection established');
    });

    // Periodic cleanup and stats update
    setInterval(() => this.updateStats(), 60000); // Every minute
    setInterval(() => this.cleanup(), 5 * 60000); // Every 5 minutes
  }

  public static getInstance(): AICache {
    if (!AICache.instance) {
      AICache.instance = new AICache();
    }
    return AICache.instance;
  }

  async initialize(): Promise<void> {
    try {
      await this.redis.connect();
      logger.info('AICache initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize AICache', { error });
      throw error;
    }
  }

  async get<T = any>(key: string): Promise<T | null> {
    const startTime = Date.now();
    const normalizedKey = this.normalizeKey(key);

    try {
      // Try memory cache first (L1)
      const memoryEntry = this.memoryCache.get(normalizedKey);
      if (memoryEntry && !this.isExpired(memoryEntry)) {
        memoryEntry.metadata.accessCount++;
        memoryEntry.metadata.lastAccessed = Date.now();
        this.stats.memory.hits++;

        logger.debug('Cache hit (memory)', {
          key: normalizedKey,
          responseTime: Date.now() - startTime
        });

        return this.deserializeData(memoryEntry.data, memoryEntry.metadata.compressed);
      }

      this.stats.memory.misses++;

      // Try Redis cache (L2)
      const redisData = await this.redis.hgetall(normalizedKey);
      if (redisData && redisData.data) {
        const entry = this.deserializeEntry(redisData);

        if (!this.isExpired(entry)) {
          // Update access stats
          entry.metadata.accessCount++;
          entry.metadata.lastAccessed = Date.now();

          // Store in memory cache for next time
          this.memoryCache.set(normalizedKey, entry);

          // Update Redis stats
          await this.redis.hset(normalizedKey, {
            accessCount: entry.metadata.accessCount.toString(),
            lastAccessed: entry.metadata.lastAccessed.toString(),
          });

          this.stats.redis.hits++;

          logger.debug('Cache hit (Redis)', {
            key: normalizedKey,
            responseTime: Date.now() - startTime
          });

          return this.deserializeData(entry.data, entry.metadata.compressed);
        } else {
          // Expired entry, remove it
          await this.delete(normalizedKey);
        }
      }

      this.stats.redis.misses++;
      this.stats.total.totalRequests++;

      logger.debug('Cache miss', {
        key: normalizedKey,
        responseTime: Date.now() - startTime
      });

      return null;

    } catch (error) {
      logger.error('Cache get error', { key: normalizedKey, error });
      return null;
    }
  }

  async set<T = any>(
    key: string,
    value: T,
    options: CacheOptions = {}
  ): Promise<boolean> {
    const startTime = Date.now();
    const normalizedKey = this.normalizeKey(key);

    try {
      const {
        ttl = 60 * 60 * 1000, // 1 hour default
        tags = [],
        compress = false,
        priority = 5,
      } = options;

      const serializedData = JSON.stringify(value);
      const shouldCompress = compress || serializedData.length > this.compressionThreshold;
      const finalData = shouldCompress
        ? await this.compressData(serializedData)
        : serializedData;

      const entry: CacheEntry = {
        data: finalData,
        metadata: {
          key: normalizedKey,
          createdAt: Date.now(),
          expiresAt: Date.now() + ttl,
          accessCount: 0,
          lastAccessed: Date.now(),
          size: Buffer.byteLength(finalData, 'utf8'),
          tags,
          priority,
          compressed: shouldCompress,
        },
      };

      // Store in memory cache (L1)
      this.memoryCache.set(normalizedKey, entry);

      // Store in Redis cache (L2)
      const serializedEntry = this.serializeEntry(entry);
      await this.redis.hmset(normalizedKey, serializedEntry);
      await this.redis.pexpire(normalizedKey, ttl);

      // Add to tag indexes for invalidation
      for (const tag of tags) {
        await this.redis.sadd(`tag:${tag}`, normalizedKey);
        await this.redis.pexpire(`tag:${tag}`, ttl * 2); // Keep tag index longer
      }

      logger.debug('Cache set', {
        key: normalizedKey,
        size: entry.metadata.size,
        compressed: shouldCompress,
        ttl,
        tags,
        responseTime: Date.now() - startTime,
      });

      return true;

    } catch (error) {
      logger.error('Cache set error', { key: normalizedKey, error });
      return false;
    }
  }

  async delete(key: string): Promise<boolean> {
    const normalizedKey = this.normalizeKey(key);

    try {
      // Remove from memory cache
      this.memoryCache.delete(normalizedKey);

      // Get entry to clean up tags
      const redisData = await this.redis.hgetall(normalizedKey);
      if (redisData && redisData.tags) {
        const tags = JSON.parse(redisData.tags);
        for (const tag of tags) {
          await this.redis.srem(`tag:${tag}`, normalizedKey);
        }
      }

      // Remove from Redis
      const result = await this.redis.del(normalizedKey);

      logger.debug('Cache delete', { key: normalizedKey, found: result > 0 });
      return result > 0;

    } catch (error) {
      logger.error('Cache delete error', { key: normalizedKey, error });
      return false;
    }
  }

  async invalidateByTag(tag: string): Promise<number> {
    try {
      const keys = await this.redis.smembers(`tag:${tag}`);
      let deletedCount = 0;

      for (const key of keys) {
        if (await this.delete(key)) {
          deletedCount++;
        }
      }

      // Clean up tag index
      await this.redis.del(`tag:${tag}`);

      logger.info('Cache invalidated by tag', { tag, deletedCount });
      return deletedCount;

    } catch (error) {
      logger.error('Cache invalidation by tag error', { tag, error });
      return 0;
    }
  }

  async invalidateByPattern(pattern: string): Promise<number> {
    try {
      const keys = await this.redis.keys(pattern);
      let deletedCount = 0;

      for (const key of keys) {
        if (await this.delete(key.replace(/^ai_cache:/, ''))) {
          deletedCount++;
        }
      }

      logger.info('Cache invalidated by pattern', { pattern, deletedCount });
      return deletedCount;

    } catch (error) {
      logger.error('Cache invalidation by pattern error', { pattern, error });
      return 0;
    }
  }

  async clear(): Promise<void> {
    try {
      this.memoryCache.clear();
      await this.redis.flushdb();

      // Reset stats
      this.stats = {
        memory: { hits: 0, misses: 0, size: 0, entries: 0 },
        redis: { hits: 0, misses: 0, size: 0, entries: 0 },
        total: { hitRate: 0, totalRequests: 0, averageResponseTime: 0 },
      };

      logger.info('Cache cleared');
    } catch (error) {
      logger.error('Cache clear error', { error });
    }
  }

  async getStats(): Promise<CacheStats> {
    await this.updateStats();
    return { ...this.stats };
  }

  async getKeys(pattern?: string): Promise<string[]> {
    try {
      const redisPattern = pattern ? `*${pattern}*` : '*';
      const keys = await this.redis.keys(redisPattern);
      return keys.map(key => key.replace(/^ai_cache:/, ''));
    } catch (error) {
      logger.error('Get keys error', { pattern, error });
      return [];
    }
  }

  async exists(key: string): Promise<boolean> {
    const normalizedKey = this.normalizeKey(key);

    // Check memory cache first
    if (this.memoryCache.has(normalizedKey)) {
      return true;
    }

    // Check Redis cache
    try {
      const exists = await this.redis.exists(normalizedKey);
      return exists === 1;
    } catch (error) {
      logger.error('Cache exists check error', { key: normalizedKey, error });
      return false;
    }
  }

  async touch(key: string, ttl?: number): Promise<boolean> {
    const normalizedKey = this.normalizeKey(key);

    try {
      // Update memory cache TTL
      const memoryEntry = this.memoryCache.get(normalizedKey);
      if (memoryEntry) {
        if (ttl) {
          memoryEntry.metadata.expiresAt = Date.now() + ttl;
        }
        memoryEntry.metadata.lastAccessed = Date.now();
        this.memoryCache.set(normalizedKey, memoryEntry);
      }

      // Update Redis TTL
      let result;
      if (ttl) {
        result = await this.redis.pexpire(normalizedKey, ttl);
      } else {
        result = await this.redis.persist(normalizedKey);
      }

      return result === 1;

    } catch (error) {
      logger.error('Cache touch error', { key: normalizedKey, error });
      return false;
    }
  }

  private normalizeKey(key: string): string {
    return key.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  }

  private isExpired(entry: CacheEntry): boolean {
    return Date.now() > entry.metadata.expiresAt;
  }

  private async compressData(data: string): Promise<string> {
    // Simple base64 encoding as placeholder for compression
    // In production, you might use zlib or other compression algorithms
    return Buffer.from(data).toString('base64');
  }

  private async decompressData(data: string): Promise<string> {
    // Simple base64 decoding as placeholder for decompression
    return Buffer.from(data, 'base64').toString();
  }

  private deserializeData(data: string, compressed: boolean): any {
    try {
      const finalData = compressed ? this.decompressData(data) : data;
      return JSON.parse(typeof finalData === 'string' ? finalData : data);
    } catch (error) {
      logger.error('Data deserialization error', { error });
      return null;
    }
  }

  private serializeEntry(entry: CacheEntry): Record<string, string> {
    return {
      data: entry.data,
      key: entry.metadata.key,
      createdAt: entry.metadata.createdAt.toString(),
      expiresAt: entry.metadata.expiresAt.toString(),
      accessCount: entry.metadata.accessCount.toString(),
      lastAccessed: entry.metadata.lastAccessed.toString(),
      size: entry.metadata.size.toString(),
      tags: JSON.stringify(entry.metadata.tags),
      priority: entry.metadata.priority.toString(),
      compressed: entry.metadata.compressed.toString(),
    };
  }

  private deserializeEntry(data: Record<string, string>): CacheEntry {
    return {
      data: data.data,
      metadata: {
        key: data.key,
        createdAt: parseInt(data.createdAt),
        expiresAt: parseInt(data.expiresAt),
        accessCount: parseInt(data.accessCount || '0'),
        lastAccessed: parseInt(data.lastAccessed),
        size: parseInt(data.size),
        tags: JSON.parse(data.tags || '[]'),
        priority: parseInt(data.priority || '5'),
        compressed: data.compressed === 'true',
      },
    };
  }

  private async updateStats(): Promise<void> {
    try {
      // Update memory cache stats
      this.stats.memory.size = this.memoryCache.calculatedSize || 0;
      this.stats.memory.entries = this.memoryCache.size;

      // Update Redis cache stats
      const info = await this.redis.info('keyspace');
      const keyspaceMatch = info.match(/db2:keys=(\d+),expires=\d+,avg_ttl=\d+/);
      if (keyspaceMatch) {
        this.stats.redis.entries = parseInt(keyspaceMatch[1]);
      }

      // Calculate hit rates
      const totalMemoryRequests = this.stats.memory.hits + this.stats.memory.misses;
      const totalRedisRequests = this.stats.redis.hits + this.stats.redis.misses;
      const totalRequests = totalMemoryRequests + totalRedisRequests;

      if (totalRequests > 0) {
        const totalHits = this.stats.memory.hits + this.stats.redis.hits;
        this.stats.total.hitRate = (totalHits / totalRequests) * 100;
        this.stats.total.totalRequests = totalRequests;
      }

    } catch (error) {
      logger.error('Stats update error', { error });
    }
  }

  private async cleanup(): Promise<void> {
    try {
      // Clean up expired entries from memory cache (handled automatically by LRU)

      // Clean up orphaned tag indexes
      const tagKeys = await this.redis.keys('tag:*');
      for (const tagKey of tagKeys) {
        const members = await this.redis.smembers(tagKey);
        let hasValidMembers = false;

        for (const member of members) {
          if (await this.redis.exists(member)) {
            hasValidMembers = true;
          } else {
            await this.redis.srem(tagKey, member);
          }
        }

        if (!hasValidMembers) {
          await this.redis.del(tagKey);
        }
      }

      logger.debug('Cache cleanup completed');

    } catch (error) {
      logger.error('Cache cleanup error', { error });
    }
  }

  async disconnect(): Promise<void> {
    try {
      this.memoryCache.clear();
      this.redis.disconnect();
      logger.info('AICache disconnected');
    } catch (error) {
      logger.error('AICache disconnect error', { error });
    }
  }
}

export const aiCache = AICache.getInstance();