const { randomUUID } = require('node:crypto');

const usersByEmail = new Map();

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function findByEmail(email) {
  return usersByEmail.get(normalizeEmail(email));
}

function createUser({ name, email, passwordHash, role }) {
  const normalizedEmail = normalizeEmail(email);
  const user = {
    id: randomUUID(),
    name,
    email: normalizedEmail,
    passwordHash,
    role,
    createdAt: new Date().toISOString(),
  };

  usersByEmail.set(normalizedEmail, user);
  return user;
}

function resetStore() {
  usersByEmail.clear();
}

module.exports = { createUser, findByEmail, normalizeEmail, resetStore };
