const { v4: uuidv4 } = require('uuid');

const users = new Map();

const inMemoryStore = {
  getAll: async () => Array.from(users.values()),
  getById: async (id) => users.get(id) || null,
  getByEmail: async (email) => {
    for (const user of users.values()) {
      if (user.email === email.toLowerCase()) return user;
    }
    return null;
  },
  create: async (userData) => {
    const id = uuidv4();
    const user = { _id: id, ...userData, email: userData.email.toLowerCase(), role: userData.role || 'user', createdAt: new Date(), updatedAt: new Date() };
    users.set(id, user);
    return user;
  },
  update: async (id, updates) => {
    const user = users.get(id);
    if (!user) return null;
    const updated = { ...user, ...updates, _id: id, updatedAt: new Date() };
    users.set(id, updated);
    return updated;
  },
  delete: async (id) => {
    const user = users.get(id);
    if (!user) return null;
    users.delete(id);
    return user;
  },
};

module.exports = inMemoryStore;
