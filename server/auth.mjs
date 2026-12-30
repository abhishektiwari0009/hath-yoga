import crypto from 'node:crypto';
import { sanitizeUser } from './db.mjs';

export const SESSION_COOKIE_NAME = 'nihy_session';
const SESSION_TTL_DAYS = 7;

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function parseCookies(cookieHeader = '') {
  const out = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

export function createSession(db, userId) {
  // Opportunistically remove expired sessions
  db.prepare("DELETE FROM sessions WHERE expires_at <= datetime('now')").run();

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000)
    .toISOString()
    .replace('T', ' ')
    .slice(0, 19);

  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
    tokenHash,
    userId,
    expiresAt,
  );

  return { rawToken, maxAgeSeconds: SESSION_TTL_DAYS * 24 * 60 * 60 };
}

export function deleteSession(db, req) {
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return;
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(rawToken));
}

export function makeSessionCookieHeader(rawToken, maxAgeSeconds) {
  const isProd = process.env.NODE_ENV === 'production' && process.env.FORCE_SECURE_COOKIE === '1';
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isProd) attrs.push('Secure');
  return attrs.join('; ');
}

export function makeClearSessionCookieHeader() {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function getAuthenticatedUser(db, req) {
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;

  const row = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.member_code, u.created_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > datetime('now')`,
    )
    .get(hashToken(rawToken));

  if (!row) return null;

  const certCount = db
    .prepare(
      `SELECT COUNT(*) AS count
       FROM certificates
       WHERE user_id = ? OR LOWER(recipient_email) = LOWER(?)`,
    )
    .get(row.id, row.email).count;

  return sanitizeUser(row, certCount);
}
