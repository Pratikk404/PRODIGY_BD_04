const express = require('express');
const router = express.Router();
const { cache } = require('../config/cache');
const { authenticate, authorize } = require('../middleware/auth');

/**
 * GET /cache/stats
 * Get cache statistics (admin only)
 */
router.get('/stats', authenticate, authorize('admin', 'owner'), async (req, res) => {
  try {
    const stats = await cache.getStats();
    res.status(200).json({
      success: true,
      data: {
        ...stats,
        defaultTTL: parseInt(process.env.CACHE_TTL || '300'),
        configured: process.env.USE_IN_MEMORY_CACHE !== 'true',
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
});

/**
 * DELETE /cache/flush
 * Flush all cache entries (admin only)
 */
router.delete('/flush', authenticate, authorize('admin'), async (req, res) => {
  try {
    await cache.flush();
    res.status(200).json({ success: true, message: 'Cache flushed successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
});

/**
 * DELETE /cache/:key
 * Delete a specific cache key (admin only)
 */
router.delete('/:key', authenticate, authorize('admin'), async (req, res) => {
  try {
    await cache.del(req.params.key);
    res.status(200).json({ success: true, message: `Cache key '${req.params.key}' deleted` });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
});

module.exports = router;
