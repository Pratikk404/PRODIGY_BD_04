/**
 * Performance measurement middleware
 * Tracks response times for all requests
 */
const performanceMetrics = {
  requestCount: 0,
  totalTime: 0,
  slowestRequest: { time: 0, path: '' },
  fastestRequest: { time: Infinity, path: '' },
  byEndpoint: {},
};

const performanceMiddleware = (req, res, next) => {
  const start = performance.now();

  // Override end to capture timing
  const originalEnd = res.end;
  res.end = function (...args) {
    const duration = performance.now() - start;

    performanceMetrics.requestCount++;
    performanceMetrics.totalTime += duration;

    if (duration > performanceMetrics.slowestRequest.time) {
      performanceMetrics.slowestRequest = { time: duration, path: req.originalUrl, method: req.method };
    }
    if (duration < performanceMetrics.fastestRequest.time) {
      performanceMetrics.fastestRequest = { time: duration, path: req.originalUrl, method: req.method };
    }

    const endpoint = `${req.method} ${req.route?.path || req.originalUrl}`;
    if (!performanceMetrics.byEndpoint[endpoint]) {
      performanceMetrics.byEndpoint[endpoint] = { count: 0, totalTime: 0 };
    }
    performanceMetrics.byEndpoint[endpoint].count++;
    performanceMetrics.byEndpoint[endpoint].totalTime += duration;

    return originalEnd.apply(this, args);
  };

  next();
};

const getPerformanceMetrics = () => {
  const avgTime = performanceMetrics.requestCount > 0
    ? performanceMetrics.totalTime / performanceMetrics.requestCount
    : 0;

  const endpoints = Object.entries(performanceMetrics.byEndpoint).map(([endpoint, data]) => ({
    endpoint,
    count: data.count,
    avgTime: data.totalTime / data.count,
  }));

  return {
    requestCount: performanceMetrics.requestCount,
    totalTime: performanceMetrics.totalTime.toFixed(2) + 'ms',
    averageResponseTime: avgTime.toFixed(2) + 'ms',
    slowestRequest: performanceMetrics.slowestRequest,
    fastestRequest: performanceMetrics.fastestRequest.time === Infinity ? null : performanceMetrics.fastestRequest,
    endpoints: endpoints.sort((a, b) => b.count - a.count),
  };
};

module.exports = { performanceMiddleware, getPerformanceMetrics };
