const { createHmac, timingSafeEqual } = require('node:crypto');

const ISSUER = 'large-system-auth-service';
const AUDIENCE = 'large-system-erp';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be set and contain at least 32 characters');
  }
  return secret;
}

function signatureFor(unsignedToken) {
  return createHmac('sha256', getJwtSecret()).update(unsignedToken).digest('base64url');
}

function verifyToken(token) {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Malformed JWT');

  const [encodedHeader, encodedPayload, suppliedSignature] = parts;
  const unsignedToken = `${encodedHeader}.${encodedPayload}`;
  const expectedSignature = signatureFor(unsignedToken);
  const suppliedBytes = Buffer.from(suppliedSignature);
  const expectedBytes = Buffer.from(expectedSignature);

  if (
    suppliedBytes.length !== expectedBytes.length ||
    !timingSafeEqual(suppliedBytes, expectedBytes)
  ) {
    throw new Error('Invalid JWT signature');
  }

  let header;
  let payload;
  try {
    header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch (error) {
    throw new Error('Malformed JWT payload');
  }

  const now = Math.floor(Date.now() / 1000);
  if (header.alg !== 'HS256' || header.typ !== 'JWT') throw new Error('Unsupported JWT');
  if (payload.iss !== ISSUER || payload.aud !== AUDIENCE) throw new Error('Invalid JWT claims');
  if (!Number.isInteger(payload.exp) || payload.exp <= now) throw new Error('Expired JWT');
  if (!payload.sub || !payload.email || !payload.role) throw new Error('Incomplete JWT');

  return payload;
}

function authenticate(req) {
  const authorization = req.headers.authorization || '';
  const match = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match) throw new Error('A Bearer token is required');
  return verifyToken(match[1]);
}

module.exports = { authenticate, getJwtSecret, verifyToken };
