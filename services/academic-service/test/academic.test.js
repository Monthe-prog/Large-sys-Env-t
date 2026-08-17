const { before, after, describe, test } = require('node:test');
const assert = require('node:assert/strict');

const { createApp } = require('../src/app');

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

async function request(path, headers = {}) {
  const response = await fetch(`${baseUrl}${path}`, { headers });
  return { status: response.status, body: await response.json() };
}

const gatewayHeaders = {
  'x-user-id': 'user-1',
  'x-user-email': 'student@example.test',
  'x-user-role': 'student',
};

describe('academic service', () => {
  test('reports healthy status', async () => {
    const response = await request('/health');
    assert.equal(response.status, 200);
    assert.equal(response.body.service, 'academic-service');
  });

  test('requires gateway identity headers for module data', async () => {
    const response = await request('/api/academic/students');
    assert.equal(response.status, 401);
  });

  test('lists students and records the authenticated gateway user', async () => {
    const response = await request('/api/academic/students?q=sam', gatewayHeaders);

    assert.equal(response.status, 200);
    assert.equal(response.body.handledBy, 'academic-service');
    assert.equal(response.body.requestedBy.email, 'student@example.test');
    assert.equal(response.body.students.length, 1);
    assert.equal(response.body.students[0].id, 'stu-1001');
  });

  test('returns a single student and courses', async () => {
    const student = await request('/api/academic/students/stu-1002', gatewayHeaders);
    assert.equal(student.status, 200);
    assert.equal(student.body.student.email, 'nora.networks@example.test');

    const courses = await request('/api/academic/courses', gatewayHeaders);
    assert.equal(courses.status, 200);
    assert.equal(courses.body.courses.length, 2);
  });
});
