const Redis = require('ioredis');

let redis = null;

// In-memory cache fallback
const memoryCache = new Map();

/**
 * Connect to Redis (or use in-memory fallback)
 */
const connectCache = async () => {
  const useInMemoryCache = process.env.USE_IN_MEMORY_CACHE === 'true';

  if (useInMemoryCache) {
    console.log('📦 Running with in-memory cache (no Redis required)');
    return null;
  }

  try {
    redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      password: process.env.REDIS_PASSWORD || undefined,
      retryStrategy: (times) => {
        if (times > 3) {
          console.log('⚠️  Redis max retries reached. Falling back to in-memory cache.');
          process.env.USE_IN_MEMORY_CACHE = 'true';
          return null;
        }
        return Math.min(times * 200, 2000);
      },
    });

    redis.on('connect', () => {
      console.log('✅ Redis connected');
    });

    redis.on('error', (err) => {
      console.error(`❌ Redis error: ${err.message}`);
    });

    return redis;
  } catch (error) {
    console.error(`❌ Redis connection failed: ${error.message}`);
    console.log('⚠️  Falling back to in-memory cache...');
    process.env.USE_IN_MEMORY_CACHE = 'true';
    return null;
  }
};

/**
 * Cache operations abstraction
 */
const cache = {
  /**
   * Get a value from cache
   */
  get: async (key) => {
    if (process.env.USE_IN_MEMORY_CACHE === 'true') {
      const item = memoryCache.get(key);
      if (!item) return null;
      if (item.expiry && Date.now() > item.expiry) {
        memoryCache.delete(key);
        return null;
      }
      return item.value;
    }
    return redis ? await redis.get(key) : null;
  },

  /**
   * Set a value in cache
   * @param {string} key
   * @param {any} value
   * @param {number} ttl - Time to live in seconds
   */
  set: async (key, value, ttl) => {
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);

    if (process.env.USE_IN_MEMORY_CACHE === 'true') {
      const expiry = ttl ? Date.now() + ttl * 1000 : null;
      memoryCache.set(key, { value: serialized, expiry });
      return;
    }

    if (redis) {
      if (ttl) {
        await redis.setex(key, ttl, serialized);
      } else {
        await redis.set(key, serialized);
      }
    }
  },

  /**
   * Delete a key from cache
   */
  del: async (key) => {
    if (process.env.USE_IN_MEMORY_CACHE === 'true') {
      memoryCache.delete(key);
      return;
    }
    if (redis) await redis.del(key);
  },

  /**
   * Delete all keys matching a pattern
   * @param {string} pattern - e.g., 'users:*'
   */
  delPattern: async (pattern) => {
    if (process.env.USE_IN_MEMORY_CACHE === 'true') {
      const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
      for (const key of memoryCache.keys()) {
        if (regex.test(key)) memoryCache.delete(key);
      }
      return;
    }
    if (redis) {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    }
  },

  /**
   * Get cache statistics
   */
  getStats: async () => {
    if (process.env.USE_IN_MEMORY_CACHE === 'true') {
      return {
        type: 'in-memory',
        keys: memoryCache.size,
        keysList: Array.from(memoryCache.keys()),
      };
    }
    if (redis) {
      const info = await redis.info('stats');
      const hits = info.match(/keyspace_hits:(\d+)/)?.[1] || '0';
      const misses = info.match(/keyspace_misses:(\d+)/)?.[1] || '0';
      const dbSize = await redis.dbsize();
      return {
        type: 'redis',
        keys: dbSize,
        hits: parseInt(hits),
        misses: parseInt(misses),
        hitRate: parseInt(hits) + parseInt(misses) > 0
          ? ((parseInt(hits) / (parseInt(hits) + parseInt(misses))) * 100).toFixed(2) + '%'
          : 'N/A',
      };
    }
    return { type: 'none' };
  },

  /**
   * Flush all cache
   */
  flush: async () => {
    if (process.env.USE_IN_MEMORY_CACHE === 'true') {
      memoryCache.clear();
      return;
    }
    if (redis) await redis.flushdb();
  },
};

module.exports = { connectCache, cache };
