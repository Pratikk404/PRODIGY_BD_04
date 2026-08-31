const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const inMemoryStore = require('../store/users');
const { validateRegistration, validateLogin } = require('../middleware/validate');

const getStore = () => {
  if (process.env.USE_IN_MEMORY === 'true') return inMemoryStore;
  return {
    getByEmail: async (email) => {
      const user = await User.findOne({ email: email.toLowerCase() });
      return user ? user.toJSON() : null;
    },
    create: async (data) => {
      const user = new User(data);
      await user.save();
      return user.toJSON();
    },
  };
};

router.post('/register', validateRegistration, async (req, res) => {
  try {
    const store = getStore();
    const { name, email, password, age, role } = req.body;

    const existingUser = await store.getByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Bad Request', message: `User with email '${email}' already exists` });
    }

    const salt = await bcrypt.genSalt(parseInt(process.env.BCRYPT_ROUNDS || '10'));
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await store.create({
      name: name.trim(),
      email: email.toLowerCase(),
      password: hashedPassword,
      age: age || undefined,
      role: role || 'user',
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: { id: newUser._id || newUser.id, name: newUser.name, email: newUser.email, role: newUser.role },
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
});

router.post('/login', validateLogin, async (req, res) => {
  try {
    const store = getStore();
    const { email, password } = req.body;

    const user = await store.getByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized', message: 'Invalid email or password' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Unauthorized', message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user._id || user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: { token, user: { id: user._id || user.id, name: user.name, email: user.email, role: user.role } },
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
});

module.exports = router;
