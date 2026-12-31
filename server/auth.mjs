import crypto from 'node:crypto';
import { countCertificatesForUser, sanitizeUser, toObjectId } from './db.mjs';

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

export async function createSession(db, userId) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const maxAgeSeconds = SESSION_TTL_DAYS * 24 * 60 * 60;
  const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000);

  await db.collection('sessions').insertOne({
    tokenHash,
    userId: toObjectId(userId),
    expiresAt,
    createdAt: new Date(),
  });

  return { rawToken, maxAgeSeconds };
}

export async function deleteSession(db, req) {
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return;
  await db.collection('sessions').deleteOne({ tokenHash: hashToken(rawToken) });
}

function shouldUseSecureCookie(req) {
  if (process.env.FORCE_SECURE_COOKIE === '1') return true;
  if (process.env.FORCE_SECURE_COOKIE === '0') return false;
  if (req?.socket?.encrypted) return true;
  const forwardedProto = String(req?.headers?.['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return forwardedProto === 'https';
}

export function makeSessionCookieHeader(rawToken, maxAgeSeconds, req) {
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (shouldUseSecureCookie(req)) attrs.push('Secure');
  return attrs.join('; ');
}

export function makeClearSessionCookieHeader(req) {
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (shouldUseSecureCookie(req)) attrs.push('Secure');
  return attrs.join('; ');
}

export async function getAuthenticatedUser(db, req) {
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;

  const session = await db.collection('sessions').findOne({
    tokenHash: hashToken(rawToken),
    expiresAt: { $gt: new Date() },
  });
  if (!session) return null;

  const user = await db.collection('users').findOne(
    { _id: session.userId },
    { projection: { passwordHash: 0, passwordSalt: 0 } },
  );
  if (!user) return null;

  const certCount = await countCertificatesForUser(db, user._id, user.email);
  return sanitizeUser(user, certCount);
}
