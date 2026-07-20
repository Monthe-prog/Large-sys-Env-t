const { verifyToken } = require('./jwt');
const { HttpError } = require('../http');

function authenticate(req) {
  const authorization = req.headers.authorization || '';
  const match = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    throw new HttpError(401, 'A Bearer token is required');
  }

  try {
    return verifyToken(match[1]);
  } catch (error) {
    throw new HttpError(401, 'Token is invalid or expired');
  }
}

function authorize(user, ...allowedRoles) {
  if (!user) throw new HttpError(401, 'Authentication is required');
  if (!allowedRoles.includes(user.role)) {
    throw new HttpError(403, 'This role is not allowed');
  }
}

module.exports = { authenticate, authorize };
