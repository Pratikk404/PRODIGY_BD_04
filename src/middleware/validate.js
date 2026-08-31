const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateRegistration = (req, res, next) => {
  const { name, email, password, age, role } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    errors.push('Name must be a non-empty string (min 2 characters)');
  }

  if (!email || typeof email !== 'string' || !emailRegex.test(email)) {
    errors.push('A valid email address is required');
  }

  if (!password || typeof password !== 'string') {
    errors.push('Password is required');
  } else if (password.length < 6) {
    errors.push('Password must be at least 6 characters');
  }

  if (age !== undefined) {
    if (typeof age !== 'number' || !Number.isInteger(age)) {
      errors.push('Age must be an integer');
    } else if (age < 0 || age > 150) {
      errors.push('Age must be between 0 and 150');
    }
  }

  const validRoles = ['user', 'admin', 'owner'];
  if (role && !validRoles.includes(role)) {
    errors.push(`Role must be one of: ${validRoles.join(', ')}`);
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Bad Request', message: 'Validation failed', details: errors });
  }
  next();
};

const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  const errors = [];

  if (!email || typeof email !== 'string' || !emailRegex.test(email)) {
    errors.push('A valid email address is required');
  }
  if (!password || typeof password !== 'string') {
    errors.push('Password is required');
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Bad Request', message: 'Validation failed', details: errors });
  }
  next();
};

module.exports = { validateRegistration, validateLogin };
