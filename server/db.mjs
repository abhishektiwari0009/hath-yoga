import 'dotenv/config';
import crypto from 'node:crypto';
import { Binary, MongoClient, ObjectId } from 'mongodb';

export const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nihy';

function resolveDbName(uri) {
  if (process.env.MONGODB_DB_NAME && process.env.MONGODB_DB_NAME.trim()) {
    return process.env.MONGODB_DB_NAME.trim();
  }
  try {
    const parsed = new URL(uri);
    const dbPath = parsed.pathname.replace(/^\//, '').trim();
    if (dbPath) return dbPath;
  } catch {
    // ignore malformed URI here; MongoClient will raise a clear error
  }
  return 'nihy';
}

export const MONGODB_DB_NAME = resolveDbName(MONGODB_URI);

let clientPromise = null;
let dbPromise = null;

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password, storedHash, storedSalt) {
  if (!storedHash || !storedSalt) return false;
  const derived = crypto.scryptSync(password, storedSalt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function toObjectId(value) {
  if (!value) return null;
  if (value instanceof ObjectId) return value;
  const str = String(value);
  if (!ObjectId.isValid(str)) return null;
  return new ObjectId(str);
}

export function toNodeBuffer(value) {
  if (!value) return null;
  if (Buffer.isBuffer(value)) return value;
  if (value instanceof Binary) {
    return Buffer.from(value.buffer.subarray(0, value.position));
  }
  if (value instanceof Uint8Array) {
    return Buffer.from(value);
  }
  return null;
}

export async function generateMemberCode(db) {
  const year = new Date().getFullYear();
  const counterId = `member_${year}`;
  const res = await db.collection('counters').findOneAndUpdate(
    { _id: counterId },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' },
  );
  const seq = res?.seq || 1;
  return `NIHY-M-${year}-${String(seq).padStart(4, '0')}`;
}

async function ensureIndexes(db) {
  await Promise.all([
    db.collection('users').createIndex({ email: 1 }, { unique: true }),
    db.collection('users').createIndex({ memberCode: 1 }, { unique: true, sparse: true }),
    db.collection('sessions').createIndex({ tokenHash: 1 }, { unique: true }),
    db.collection('sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection('sessions').createIndex({ userId: 1 }),
    db.collection('certificates').createIndex({ certificateNumber: 1 }, { unique: true }),
    db.collection('certificates').createIndex({ userId: 1 }),
    db.collection('certificates').createIndex({ recipientEmail: 1 }),
    db.collection('enrollments').createIndex({ userId: 1 }),
    db.collection('enrollments').createIndex({ createdAt: -1 }),
  ]);
}

async function ensureBootstrapAdmin(db) {
  const adminEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = String(process.env.ADMIN_PASSWORD || '');
  if (!adminEmail || !adminPassword) return;

  const adminName = String(process.env.ADMIN_NAME || 'Institute Administrator').trim();
  const adminPhone = String(process.env.ADMIN_PHONE || '').trim();

  const existing = await db.collection('users').findOne({ email: adminEmail });
  if (existing) {
    if (existing.role !== 'admin') {
      await db
        .collection('users')
        .updateOne({ _id: existing._id }, { $set: { role: 'admin' } });
    }
    return;
  }

  const { hash, salt } = hashPassword(adminPassword);
  const memberCode = await generateMemberCode(db);
  await db.collection('users').insertOne({
    fullName: adminName,
    email: adminEmail,
    phone: adminPhone,
    passwordHash: hash,
    passwordSalt: salt,
    role: 'admin',
    memberCode,
    createdAt: new Date(),
  });
  console.log(`[NIHY] Bootstrap admin account ensured for ${adminEmail}`);
}

export async function getDatabase() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const client = new MongoClient(MONGODB_URI, {
        serverSelectionTimeoutMS: 8000,
      });
      clientPromise = client.connect();
      await clientPromise;
      const db = client.db(MONGODB_DB_NAME);
      await ensureIndexes(db);
      await ensureBootstrapAdmin(db);
      return db;
    })().catch((err) => {
      dbPromise = null;
      clientPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

export async function closeDatabase() {
  if (clientPromise) {
    const client = await clientPromise;
    await client.close();
  }
  clientPromise = null;
  dbPromise = null;
}

export function sanitizeUser(doc, certCount = 0) {
  if (!doc) return null;
  return {
    id: String(doc._id),
    fullName: doc.fullName,
    email: doc.email,
    phone: doc.phone || '',
    role: doc.role,
    memberCode: doc.memberCode,
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt,
    certificateCount: certCount,
  };
}

export async function claimCertificatesForUser(db, userId, email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const oid = toObjectId(userId);
  if (!oid || !normalizedEmail) return 0;

  const result = await db.collection('certificates').updateMany(
    { userId: null, recipientEmail: normalizedEmail },
    { $set: { userId: oid } },
  );
  return Number(result.modifiedCount || 0);
}

export async function countCertificatesForUser(db, userId, email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const oid = toObjectId(userId);
  return db.collection('certificates').countDocuments({
    $or: [{ userId: oid }, { recipientEmail: normalizedEmail }],
  });
}

export { Binary, ObjectId };
