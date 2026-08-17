const http = require('node:http');
const { courses, findStudent, searchStudents } = require('./data');
const { HttpError, sendJson } = require('./http');

function gatewayUser(req) {
  const userId = req.headers['x-user-id'];
  const email = req.headers['x-user-email'];
  const role = req.headers['x-user-role'];

  if (!userId || !email || !role) {
    throw new HttpError(401, 'Requests must pass through the API Gateway');
  }

  return { id: userId, email, role };
}

function createApp() {
  return http.createServer((req, res) => {
    res.setHeader('access-control-allow-origin', '*');
    res.setHeader('access-control-allow-headers', 'authorization, content-type');
    res.setHeader('access-control-allow-methods', 'GET, OPTIONS');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }

    try {
      const url = new URL(req.url, 'http://localhost');
      const path = url.pathname;
      let result;

      if (req.method === 'GET' && path === '/health') {
        result = { status: 200, body: { status: 'ok', service: 'academic-service' } };
      } else if (req.method === 'GET' && path === '/api/academic/students') {
        const user = gatewayUser(req);
        const q = url.searchParams.get('q') || '';
        result = {
          status: 200,
          body: {
            service: 'academic-service',
            handledBy: 'academic-service',
            requestedBy: user,
            students: searchStudents(q),
          },
        };
      } else if (req.method === 'GET' && path.startsWith('/api/academic/students/')) {
        const user = gatewayUser(req);
        const studentId = decodeURIComponent(path.split('/').pop());
        const student = findStudent(studentId);
        if (!student) throw new HttpError(404, 'Student not found');

        result = {
          status: 200,
          body: {
            service: 'academic-service',
            handledBy: 'academic-service',
            requestedBy: user,
            student,
          },
        };
      } else if (req.method === 'GET' && path === '/api/academic/courses') {
        const user = gatewayUser(req);
        result = {
          status: 200,
          body: {
            service: 'academic-service',
            handledBy: 'academic-service',
            requestedBy: user,
            courses,
          },
        };
      } else {
        throw new HttpError(404, 'Route not found');
      }

      return sendJson(res, result.status, result.body, {
        'x-service-name': 'academic-service',
      });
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
