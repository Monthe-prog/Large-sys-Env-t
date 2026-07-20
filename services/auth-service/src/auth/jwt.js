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

function encode(value) {
  const input = typeof value === 'string' ? value : JSON.stringify(value);
  return Buffer.from(input).toString('base64url');
}

function signatureFor(unsignedToken) {
  return createHmac('sha256', getJwtSecret()).update(unsignedToken).digest('base64url');
}

function expirySeconds(value) {
  const match = /^(\d+)(s|m|h|d)$/.exec(value);
  if (!match) throw new Error('JWT_EXPIRES_IN must look like 30m, 1h, or 1d');

  const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
  return Number(match[1]) * multipliers[match[2]];
}

function signToken(user) {
  const issuedAt = Math.floor(Date.now() / 1000);
  const header = encode({ alg: 'HS256', typ: 'JWT' });
  const payload = encode({
    sub: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    iat: issuedAt,
    exp: issuedAt + expirySeconds(process.env.JWT_EXPIRES_IN || '1h'),
    iss: ISSUER,
    aud: AUDIENCE,
  });
  const unsignedToken = `${header}.${payload}`;
  return `${unsignedToken}.${signatureFor(unsignedToken)}`;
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

module.exports = { getJwtSecret, signToken, verifyToken };
