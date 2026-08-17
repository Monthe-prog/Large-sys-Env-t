const { before, after, beforeEach, describe, test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.JWT_SECRET = 'test-secret-that-is-at-least-thirty-two-characters';

const { createApp } = require('../src/app');
const { createRateLimiter } = require('../src/rate-limit');
const { signToken } = require('../../auth-service/src/auth/jwt');

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve(`http://127.0.0.1:${port}`);
    });
  });
}

function jsonServer(handler) {
  return http.createServer((req, res) => {
    handler(req, res);
  });
}

let authService;
let academicService;
let gateway;
let authUrl;
let academicUrl;
let gatewayUrl;
let limiter;

before(async () => {
  authService = jsonServer((req, res) => {
    const body = {
      service: 'auth-service',
      handledBy: 'auth-service',
      method: req.method,
      url: req.url,
    };
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  });

  academicService = jsonServer((req, res) => {
    const body = {
      service: 'academic-service',
      handledBy: 'academic-service',
      userEmail: req.headers['x-user-email'],
      userRole: req.headers['x-user-role'],
      url: req.url,
    };
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  });

  authUrl = await listen(authService);
  academicUrl = await listen(academicService);
});

after(async () => {
  if (gateway) await new Promise((resolve) => gateway.close(resolve));
  await Promise.all([
    new Promise((resolve) => authService.close(resolve)),
    new Promise((resolve) => academicService.close(resolve)),
  ]);
});

beforeEach(async () => {
  if (gateway) await new Promise((resolve) => gateway.close(resolve));
  limiter = createRateLimiter({ maxRequests: 10, windowMs: 60_000 });
  gateway = createApp({
    authServiceUrl: authUrl,
    academicServiceUrl: academicUrl,
    rateLimiter: limiter,
  });
  gatewayUrl = await listen(gateway);
});

async function request(path, { method = 'GET', body, token, forwardedFor = '203.0.113.10' } = {}) {
  const headers = { 'x-forwarded-for': forwardedFor };
  if (body) headers['content-type'] = 'application/json';
  if (token) headers.authorization = `Bearer ${token}`;

  const response = await fetch(`${gatewayUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  return {
    status: response.status,
    headers: response.headers,
    body: await response.json(),
  };
}

function tokenFor(role = 'student') {
  return signToken({
    id: `${role}-1`,
    name: role === 'admin' ? 'Ada Admin' : 'Sam Student',
    email: `${role}@example.test`,
    role,
  });
}

describe('api gateway', () => {
  test('reports gateway health', async () => {
    const response = await request('/health');
    assert.equal(response.status, 200);
    assert.equal(response.body.service, 'api-gateway');
  });

  test('routes public auth requests to the auth service', async () => {
    const response = await request('/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'student@example.test', password: 'SecurePass!2026' },
    });

    assert.equal(response.status, 200);
    assert.equal(response.headers.get('x-gateway-routed-to'), 'auth-service');
    assert.equal(response.body.handledBy, 'auth-service');
    assert.equal(response.body.url, '/api/auth/login');
  });

  test('routes service health and legacy auth demo routes', async () => {
    const authHealth = await request('/api/v1/auth/health');
    assert.equal(authHealth.status, 200);
    assert.equal(authHealth.headers.get('x-gateway-routed-to'), 'auth-service');
    assert.equal(authHealth.body.url, '/health');

    const academicHealth = await request('/api/v1/academic/health');
    assert.equal(academicHealth.status, 200);
    assert.equal(academicHealth.headers.get('x-gateway-routed-to'), 'academic-service');
    assert.equal(academicHealth.body.url, '/health');

    const dashboard = await request('/api/v1/auth/dashboard', {
      token: tokenFor('student'),
    });
    assert.equal(dashboard.status, 200);
    assert.equal(dashboard.body.url, '/api/dashboard');
  });

  test('blocks protected module requests without a token', async () => {
    const response = await request('/api/v1/academic/students');
    assert.equal(response.status, 401);
    assert.match(response.body.error, /valid Bearer token/);
  });

  test('forwards protected module requests with gateway identity headers', async () => {
    const response = await request('/api/v1/academic/students?q=sam', {
      token: tokenFor('student'),
    });

    assert.equal(response.status, 200);
    assert.equal(response.headers.get('x-gateway-routed-to'), 'academic-service');
    assert.equal(response.body.handledBy, 'academic-service');
    assert.equal(response.body.url, '/api/academic/students?q=sam');
    assert.equal(response.body.userEmail, 'student@example.test');
    assert.equal(response.body.userRole, 'student');
  });

  test('rate limits a client after 10 requests in 1 minute', async () => {
    for (let i = 0; i < 10; i += 1) {
      const response = await request('/health', { forwardedFor: '198.51.100.77' });
      assert.equal(response.status, 200);
    }

    const blocked = await request('/health', { forwardedFor: '198.51.100.77' });
    assert.equal(blocked.status, 429);
    assert.equal(blocked.headers.get('x-ratelimit-limit'), '10');
    assert.equal(blocked.headers.get('retry-after'), '60');
  });
});
