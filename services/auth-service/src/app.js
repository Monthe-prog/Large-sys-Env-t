const http = require('node:http');
const { HttpError, readJson, sendJson } = require('./http');
const { authenticate, authorize } = require('./auth/middleware');
const { register, login, currentUser } = require('./routes/auth.routes');
const { dashboard, adminArea } = require('./routes/portal.routes');

function createApp() {
  return http.createServer(async (req, res) => {
    res.setHeader('access-control-allow-origin', '*');
    res.setHeader('access-control-allow-headers', 'content-type, authorization');
    res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }

    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      let result;

      if (req.method === 'GET' && path === '/health') {
        result = { status: 200, body: { status: 'ok', service: 'auth-service' } };
      } else if (req.method === 'POST' && path === '/api/auth/register') {
        result = await register(await readJson(req));
      } else if (req.method === 'POST' && path === '/api/auth/login') {
        result = await login(await readJson(req));
      } else if (req.method === 'GET' && path === '/api/auth/me') {
        result = currentUser(authenticate(req));
      } else if (req.method === 'GET' && path === '/api/dashboard') {
        const user = authenticate(req);
        authorize(user, 'admin', 'student');
        result = dashboard(user);
      } else if (req.method === 'GET' && path === '/api/admin') {
        const user = authenticate(req);
        authorize(user, 'admin');
        result = adminArea(user);
      } else {
        throw new HttpError(404, 'Route not found');
      }

      return sendJson(res, result.status, result.body);
    } catch (error) {
      if (error instanceof HttpError) {
        return sendJson(res, error.status, { error: error.message });
      }

      console.error(error);
      return sendJson(res, 500, { error: 'Internal server error' });
    }
  });
}

module.exports = { createApp };
