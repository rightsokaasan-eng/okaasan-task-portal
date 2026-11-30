const crypto = require('node:crypto');

const HASH_PREFIX = 'scrypt';

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${HASH_PREFIX}$${salt}$${hash}`;
}

function isHashed(stored) {
  return typeof stored === 'string' && stored.startsWith(`${HASH_PREFIX}$`);
}

function verifyPassword(password, stored) {
  if (!stored || typeof password !== 'string') return false;

  if (!isHashed(stored)) {
    return stored === password;
  }

  const parts = stored.split('$');
  if (parts.length !== 3) return false;
  const salt = parts[1];
  const hash = parts[2];

  try {
    const computed = crypto.scryptSync(password, salt, 32);
    const storedBuf = Buffer.from(hash, 'hex');
    if (storedBuf.length !== computed.length) return false;
    return crypto.timingSafeEqual(storedBuf, computed);
  } catch {
    return false;
  }
}

module.exports = { hashPassword, verifyPassword, isHashed };
