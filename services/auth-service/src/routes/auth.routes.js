const { HttpError } = require('../http');
const { ROLES } = require('../auth/roles');
const { hashPassword, verifyPassword } = require('../auth/password');
const { signToken } = require('../auth/jwt');
const { createUser, findByEmail, normalizeEmail } = require('../store');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function validateRegistration(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? normalizeEmail(body.email) : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  const role = typeof body?.role === 'string' ? body.role.trim().toLowerCase() : '';

  if (name.length < 2 || name.length > 100) {
    throw new HttpError(400, 'Name must contain between 2 and 100 characters');
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    throw new HttpError(400, 'Email must be valid');
  }
  if (password.length < 8) {
    throw new HttpError(400, 'Password must contain at least 8 characters');
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new HttpError(400, 'Password must not exceed 72 UTF-8 bytes');
  }
  if (!ROLES.includes(role)) {
    throw new HttpError(400, `Role must be one of: ${ROLES.join(', ')}`);
  }

  return { name, email, password, role };
}

async function register(body) {
  const { name, email, password, role } = validateRegistration(body);
  if (findByEmail(email)) {
    throw new HttpError(409, 'An account with this email already exists');
  }

  const passwordHash = await hashPassword(password);
  const user = createUser({ name, email, passwordHash, role });
  return { status: 201, body: { user: publicUser(user) } };
}

async function login(body) {
  const email = typeof body?.email === 'string' ? normalizeEmail(body.email) : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!email || !password) {
    throw new HttpError(400, 'Email and password are required');
  }

  const user = findByEmail(email);
  const passwordMatches = user
    ? await verifyPassword(password, user.passwordHash)
    : false;

  if (!user || !passwordMatches) {
    throw new HttpError(401, 'Invalid email or password');
  }

  return {
    status: 200,
    body: { token: signToken(user), user: publicUser(user) },
  };
}

function currentUser(user) {
  return { status: 200, body: { user } };
}

module.exports = { currentUser, login, register };
