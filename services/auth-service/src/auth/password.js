const BCRYPT_COST = 12;
let bcryptModule;

async function getBcrypt() {
  bcryptModule ||= import('../../vendor/bcryptjs/index.js');
  return bcryptModule;
}

async function hashPassword(plainPassword) {
  const bcrypt = await getBcrypt();
  return bcrypt.hash(plainPassword, BCRYPT_COST);
}

async function verifyPassword(plainPassword, passwordHash) {
  const bcrypt = await getBcrypt();
  return bcrypt.compare(plainPassword, passwordHash);
}

module.exports = { BCRYPT_COST, hashPassword, verifyPassword };
