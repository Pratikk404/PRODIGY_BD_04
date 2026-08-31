require('dotenv').config();
const express = require('express');
const { connectDB } = require('./config/database');
const { connectCache, cache } = require('./config/cache');
const { performanceMiddleware, getPerformanceMetrics } = require('./middleware/performance');
const { authenticate, authorize } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const cacheRoutes = require('./routes/cache');

const app = express();
const PORT = process.env.PORT || 3004;

app.use(express.json());
app.use(performanceMiddleware);

// Health check
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Task 04 - Caching with Redis',
    status: 'Running',
    storage: process.env.USE_IN_MEMORY === 'true' ? 'In-Memory' : 'MongoDB',
    cache: process.env.USE_IN_MEMORY_CACHE === 'true' ? 'In-Memory' : 'Redis',
    endpoints: {
      'POST /auth/register': 'Register',
      'POST /auth/login': 'Login',
      'GET /users': 'All users (cached)',
      'GET /users/:id': 'User detail (cached)',
      'GET /cache/stats': 'Cache statistics',
      'DELETE /cache/flush': 'Flush cache',
    },
  });
});

// Routes
app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/cache', cacheRoutes);

// Performance endpoint (admin only)
app.get('/performance', authenticate, authorize('admin', 'owner'), (req, res) => {
  res.status(200).json({ success: true, data: getPerformanceMetrics() });
});

// 404 & Error handlers
app.use((req, res) => res.status(404).json({ error: 'Not Found', message: `${req.method} ${req.originalUrl} not found` }));
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Internal Server Error' }); });

// Start server
const startServer = async () => {
  await connectDB();
  await connectCache();

  app.listen(PORT, () => {
    console.log(`🚀 Task 04 server running on http://localhost:${PORT}`);
    console.log(`💾 Storage: ${process.env.USE_IN_MEMORY === 'true' ? 'In-Memory' : 'MongoDB'}`);
    console.log(`⚡ Cache: ${process.env.USE_IN_MEMORY_CACHE === 'true' ? 'In-Memory' : 'Redis'}`);
  });
};

startServer();
module.exports = app;
