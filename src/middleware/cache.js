const { cache } = require('../config/cache');

/**
 * Cache middleware - caches GET responses
 * @param {string} keyPrefix - Cache key prefix
 * @param {number} ttl - Time to live in seconds
 */
const cacheMiddleware = (keyPrefix, ttl) => {
  return async (req, res, next) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    const cacheKey = `${keyPrefix}:${req.originalUrl}`;

    try {
      const cachedData = await cache.get(cacheKey);

      if (cachedData) {
        console.log(`⚡ Cache HIT: ${cacheKey}`);
        const parsed = typeof cachedData === 'string' ? JSON.parse(cachedData) : cachedData;
        return res.status(200).json({
          ...parsed,
          _cached: true,
          _cacheKey: cacheKey,
        });
      }

      console.log(`💨 Cache MISS: ${cacheKey}`);

      // Store the original json method
      const originalJson = res.json.bind(res);

      // Override json to intercept the response
      res.json = (body) => {
        // Cache the response (don't await, fire and forget)
        const cacheTTL = ttl || parseInt(process.env.CACHE_TTL || '300');
        cache.set(cacheKey, body, cacheTTL).catch((err) => {
          console.error('Cache set error:', err.message);
        });

        return originalJson(body);
      };

      next();
    } catch (error) {
      console.error('Cache middleware error:', error.message);
      next();
    }
  };
};

/**
 * Invalidate cache middleware - clears relevant cache entries
 * @param {string[]} patterns - Cache key patterns to invalidate
 */
const invalidateCache = (...patterns) => {
  return async (req, res, next) => {
    // Store the original json method
    const originalJson = res.json.bind(res);

    // Override json to intercept successful responses
    res.json = (body) => {
      // Only invalidate on success (2xx status)
      if (res.statusCode >= 200 && res.statusCode < 300) {
        Promise.all(
          patterns.map(async (pattern) => {
            try {
              await cache.delPattern(pattern);
              console.log(`🗑️  Cache invalidated: ${pattern}`);
            } catch (err) {
              console.error('Cache invalidation error:', err.message);
            }
          })
        ).catch(() => {});
      }

      return originalJson(body);
    };

    next();
  };
};

module.exports = { cacheMiddleware, invalidateCache };
