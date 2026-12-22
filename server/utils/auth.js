const crypto = require('crypto');

// Simple single-admin auth without extra dependencies.
// The admin password comes from ADMIN_PASSWORD. After logging in, the client
// receives a signed token ("<expiresAt>.<signature>") that it sends back in the
// Authorization header. Changing ADMIN_PASSWORD or SESSION_SECRET logs everyone out.

// There is deliberately no default password, in any environment: without
// ADMIN_PASSWORD nobody can log in, and the server refuses to start.

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getAdminPassword() {
  return process.env.ADMIN_PASSWORD || null;
}

function getSecret() {
  // Tokens are signed with SESSION_SECRET plus the password, so changing either one
  // invalidates every existing token.
  return `${process.env.SESSION_SECRET || ''}:${getAdminPassword() || ''}`;
}

function sign(value) {
  return crypto.createHmac('sha256', getSecret()).update(value).digest('base64url');
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function checkPassword(candidate) {
  const password = getAdminPassword();
  if (!password || typeof candidate !== 'string') return false;
  return safeEqual(candidate, password);
}

function createToken(now = Date.now()) {
  const expiresAt = now + TOKEN_TTL_MS;
  return { token: `${expiresAt}.${sign(`admin.${expiresAt}`)}`, expiresAt };
}

function verifyToken(token, now = Date.now()) {
  if (!getAdminPassword() || typeof token !== 'string') return false;
  const [expiresAtRaw, signature] = token.split('.');
  const expiresAt = Number(expiresAtRaw);
  if (!signature || !Number.isFinite(expiresAt) || expiresAt < now) return false;
  return safeEqual(signature, sign(`admin.${expiresAt}`));
}

function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!verifyToken(token)) {
    return res.status(401).json({ message: 'Please log in' });
  }
  next();
}

module.exports = {
  checkPassword,
  createToken,
  verifyToken,
  requireAuth,
  getAdminPassword,
};
