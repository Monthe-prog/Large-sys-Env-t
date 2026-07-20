const { before, after, beforeEach, describe, test } = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'test-secret-that-is-at-least-thirty-two-characters';
process.env.JWT_EXPIRES_IN = '15m';

const { createApp } = require('../src/app');
const { verifyToken } = require('../src/auth/jwt');
const { verifyPassword } = require('../src/auth/password');
const { findByEmail, resetStore } = require('../src/store');

let server;
let baseUrl;

before(async () => {
  server = createApp();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));
beforeEach(() => resetStore());

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (token) headers.authorization = `Bearer ${token}`;

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  return { status: response.status, body: await response.json() };
}

async function register(role, email = `${role}@example.test`) {
  return request('/api/auth/register', {
    method: 'POST',
    body: {
      name: role === 'admin' ? 'Ada Admin' : 'Sam Student',
      email,
      password: 'SecurePass!2026',
      role,
    },
  });
}

async function login(email) {
  return request('/api/auth/login', {
    method: 'POST',
    body: { email, password: 'SecurePass!2026' },
  });
}

describe('authentication service', () => {
  test('reports healthy status', async () => {
    const response = await request('/health');
    assert.equal(response.status, 200);
    assert.equal(response.body.status, 'ok');
  });

  test('registers Admin and Student without exposing passwords', async () => {
    for (const role of ['admin', 'student']) {
      const response = await register(role);
      assert.equal(response.status, 201);
      assert.equal(response.body.user.role, role);
      assert.equal(response.body.user.password, undefined);
      assert.equal(response.body.user.passwordHash, undefined);
    }
  });

  test('stores a bcrypt hash instead of the plain password', async () => {
    await register('student');
    const storedUser = findByEmail('student@example.test');

    assert.notEqual(storedUser.passwordHash, 'SecurePass!2026');
    assert.match(storedUser.passwordHash, /^\$2[aby]\$/);
    assert.equal(await verifyPassword('SecurePass!2026', storedUser.passwordHash), true);
  });

  test('rejects invalid registration data and duplicate email casing', async () => {
    const invalidRole = await register('owner');
    assert.equal(invalidRole.status, 400);

    assert.equal((await register('admin', 'User@Example.test')).status, 201);
    assert.equal((await register('student', 'user@example.test')).status, 409);
  });

  test('logs in both roles and returns correctly signed JWTs', async () => {
    for (const role of ['admin', 'student']) {
      await register(role);
      const response = await login(`${role}@example.test`);

      assert.equal(response.status, 200);
      assert.equal(typeof response.body.token, 'string');
      const claims = verifyToken(response.body.token);
      assert.equal(claims.role, role);
      assert.equal(claims.email, `${role}@example.test`);
    }
  });

  test('rejects an incorrect password and an invalid token', async () => {
    await register('student');
    const badLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'student@example.test', password: 'wrong-password' },
    });
    assert.equal(badLogin.status, 401);

    const badToken = await request('/api/auth/me', { token: 'not-a-jwt' });
    assert.equal(badToken.status, 401);
  });

  test('enforces shared and Admin-only role rules', async () => {
    await register('admin');
    await register('student');
    const adminToken = (await login('admin@example.test')).body.token;
    const studentToken = (await login('student@example.test')).body.token;

    assert.equal((await request('/api/dashboard', { token: adminToken })).status, 200);
    assert.equal((await request('/api/dashboard', { token: studentToken })).status, 200);
    assert.equal((await request('/api/admin', { token: adminToken })).status, 200);
    assert.equal((await request('/api/admin', { token: studentToken })).status, 403);
    assert.equal((await request('/api/dashboard')).status, 401);
  });
});
