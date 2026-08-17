const http = require('node:http');
const { HttpError, readBody, sendJson } = require('./http');
const { authenticate } = require('./jwt');
const { createRateLimiter } = require('./rate-limit');

const PUBLIC_ROUTES = new Set([
  'GET /health',
  'GET /api/v1/auth/health',
  'GET /api/v1/academic/health',
  'POST /api/v1/auth/register',
  'POST /api/v1/auth/login',
]);

function clientKey(req) {
  const forwardedFor = req.headers['x-forwarded-for'];
  if (typeof forwardedFor === 'string' && forwardedFor.trim()) {
    return forwardedFor.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown-client';
}

function routeFor(req, path, config) {
  if (path === '/api/v1/auth/health') {
    return { service: 'auth-service', target: config.authServiceUrl, path: '/health' };
  }

  if (path === '/api/v1/academic/health') {
    return { service: 'academic-service', target: config.academicServiceUrl, path: '/health' };
  }

  if (path === '/api/v1/auth/dashboard') {
    return { service: 'auth-service', target: config.authServiceUrl, path: '/api/dashboard' };
  }

  if (path === '/api/v1/auth/admin') {
    return { service: 'auth-service', target: config.authServiceUrl, path: '/api/admin' };
  }

  if (path.startsWith('/api/v1/auth/')) {
    const upstreamPath = path.replace('/api/v1/auth', '/api/auth');
    return { service: 'auth-service', target: config.authServiceUrl, path: upstreamPath };
  }

  if (path.startsWith('/api/v1/academic/')) {
    const upstreamPath = path.replace('/api/v1/academic', '/api/academic');
    return { service: 'academic-service', target: config.academicServiceUrl, path: upstreamPath };
  }

  throw new HttpError(404, 'Gateway route not found');
}

function requireUser(req, method, path) {
  if (PUBLIC_ROUTES.has(`${method} ${path}`)) return null;

  try {
    return authenticate(req);
  } catch (error) {
    throw new HttpError(401, 'Gateway requires a valid Bearer token before forwarding');
  }
}

function rateLimitHeaders(result) {
  return {
    'x-ratelimit-limit': String(result.limit),
    'x-ratelimit-remaining': String(result.remaining),
    'x-ratelimit-reset': String(Math.ceil(result.resetAt / 1000)),
  };
}

async function forward(req, route, user, originalUrl) {
  const body = await readBody(req);
  const targetUrl = new URL(route.path, route.target);
  targetUrl.search = originalUrl.search;

  const headers = {
    accept: req.headers.accept || 'application/json',
    'x-forwarded-by': 'api-gateway',
  };

  if (req.headers['content-type']) headers['content-type'] = req.headers['content-type'];
  if (req.headers.authorization) headers.authorization = req.headers.authorization;
  if (user) {
    headers['x-user-id'] = user.sub;
    headers['x-user-email'] = user.email;
    headers['x-user-role'] = user.role;
  }

  const upstreamResponse = await fetch(targetUrl, {
    method: req.method,
    headers,
    body: body.length > 0 ? body : undefined,
  });

  const upstreamText = await upstreamResponse.text();
  const responseHeaders = {
    'x-gateway-routed-to': route.service,
  };

  try {
    const payload = upstreamText ? JSON.parse(upstreamText) : {};
    return { status: upstreamResponse.status, body: payload, headers: responseHeaders };
  } catch (error) {
    return {
      status: upstreamResponse.status,
      body: { service: route.service, response: upstreamText },
      headers: responseHeaders,
    };
  }
}

function createApp(options = {}) {
  const config = {
    authServiceUrl: options.authServiceUrl || process.env.AUTH_SERVICE_URL || 'http://127.0.0.1:3000',
    academicServiceUrl: options.academicServiceUrl || process.env.ACADEMIC_SERVICE_URL || 'http://127.0.0.1:3010',
  };
  const limiter = options.rateLimiter || createRateLimiter({
    maxRequests: Number(process.env.RATE_LIMIT_REQUESTS) || 10,
    windowMs: (Number(process.env.RATE_LIMIT_WINDOW_SECONDS) || 60) * 1000,
  });

  return http.createServer(async (req, res) => {
    res.setHeader('access-control-allow-origin', '*');
    res.setHeader('access-control-allow-headers', 'authorization, content-type');
    res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }

    try {
      const originalUrl = new URL(req.url, 'http://localhost');
      const path = originalUrl.pathname;
      const rate = limiter.check(clientKey(req));

      if (!rate.allowed) {
        throw new HttpError(429, 'Rate limit exceeded. Try again later.', {
          ...rateLimitHeaders(rate),
          'retry-after': String(rate.retryAfterSeconds),
        });
      }

      if (req.method === 'GET' && path === '/health') {
        return sendJson(res, 200, { status: 'ok', service: 'api-gateway' }, rateLimitHeaders(rate));
      }

      const user = requireUser(req, req.method, path);
      const route = routeFor(req, path, config);
      const proxied = await forward(req, route, user, originalUrl);

      return sendJson(res, proxied.status, proxied.body, {
        ...rateLimitHeaders(rate),
        ...proxied.headers,
      });
    } catch (error) {
      if (error instanceof HttpError) {
        return sendJson(res, error.status, { error: error.message }, error.headers);
      }

      console.error(error);
      return sendJson(res, 502, { error: 'Gateway could not reach the requested service' });
    }
  });
}

module.exports = { createApp, routeFor };
