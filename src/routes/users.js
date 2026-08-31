const express = require('express');
const router = express.Router();
const User = require('../models/User');
const inMemoryStore = require('../store/users');
const { authenticate, authorize } = require('../middleware/auth');
const { validateRegistration } = require('../middleware/validate');
const { cacheMiddleware, invalidateCache } = require('../middleware/cache');
const bcrypt = require('bcryptjs');

const getStore = () => {
  if (process.env.USE_IN_MEMORY === 'true') return inMemoryStore;
  return {
    getAll: async () => (await User.find().select('-__v -password')).map((u) => u.toJSON()),
    getById: async (id) => { const u = await User.findById(id).select('-__v -password'); return u ? u.toJSON() : null; },
    getByEmail: async (email) => { const u = await User.findOne({ email: email.toLowerCase() }); return u ? u.toJSON() : null; },
    create: async (data) => { const u = new User(data); await u.save(); return u.toJSON(); },
    update: async (id, updates) => { const u = await User.findByIdAndUpdate(id, updates, { new: true, runValidators: true }).select('-__v -password'); return u ? u.toJSON() : null; },
    delete: async (id) => { const u = await User.findByIdAndDelete(id); return u ? u.toJSON() : null; },
  };
};

// GET /users/profile - Get current user's profile (cached per user)
router.get('/profile', authenticate, cacheMiddleware('user-profile', 300), async (req, res) => {
  try {
    const store = getStore();
    const user = await store.getById(req.user.id);
    if (!user) return res.status(404).json({ error: 'Not Found', message: 'Profile not found' });
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
});

// GET /users - Get all users (cached, admin/owner only)
router.get('/', authenticate, authorize('admin', 'owner'), cacheMiddleware('users-list', parseInt(process.env.CACHE_TTL || '300')), async (req, res) => {
  try {
    const store = getStore();
    const users = await store.getAll();
    res.status(200).json({ success: true, count: users.length, data: users });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
});

// GET /users/:id - Get user by ID (cached, auth required)
router.get('/:id', authenticate, cacheMiddleware('user-detail', parseInt(process.env.CACHE_TTL || '300')), async (req, res) => {
  try {
    if (req.user.id !== req.params.id && !['admin', 'owner'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden', message: 'You can only view your own profile' });
    }
    const store = getStore();
    const user = await store.getById(req.params.id);
    if (!user) return res.status(404).json({ error: 'Not Found', message: `User '${req.params.id}' not found` });
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
});

// PUT /users/:id - Update user (invalidates relevant caches)
router.put('/:id', authenticate, invalidateCache('users-list', 'user-detail:*', 'user-profile:*'), async (req, res) => {
  try {
    if (req.user.id !== req.params.id && !['admin', 'owner'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden', message: 'You can only update your own profile' });
    }
    const store = getStore();
    const { name, email, age } = req.body;
    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (email !== undefined) updateData.email = email.toLowerCase();
    if (age !== undefined) updateData.age = age;

    const updatedUser = await store.update(req.params.id, updateData);
    if (!updatedUser) return res.status(404).json({ error: 'Not Found', message: `User '${req.params.id}' not found` });
    res.status(200).json({ success: true, message: 'User updated successfully', data: updatedUser });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
});

// DELETE /users/:id - Delete user (invalidates caches)
router.delete('/:id', authenticate, invalidateCache('users-list', 'user-detail:*', 'user-profile:*'), async (req, res) => {
  try {
    if (req.user.id !== req.params.id && !['admin', 'owner'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden', message: 'You can only delete your own account' });
    }
    const store = getStore();
    const deletedUser = await store.delete(req.params.id);
    if (!deletedUser) return res.status(404).json({ error: 'Not Found', message: `User '${req.params.id}' not found` });
    res.status(200).json({ success: true, message: 'User deleted successfully', data: deletedUser });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
});

module.exports = router;
