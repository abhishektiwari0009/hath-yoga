import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
export const DB_PATH = process.env.NIHY_DB_PATH || path.join(DATA_DIR, 'nihy.db');

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password, storedHash, storedSalt) {
  const derived = crypto.scryptSync(password, storedSalt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function generateMemberCode(id) {
  const year = new Date().getFullYear();
  return `NIHY-M-${year}-${String(id).padStart(4, '0')}`;
}

export function openDatabase(dbPath = DB_PATH) {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      phone TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
      member_code TEXT UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      certificate_number TEXT NOT NULL UNIQUE,
      user_id INTEGER,
      recipient_name TEXT NOT NULL,
      recipient_email TEXT NOT NULL COLLATE NOCASE,
      course_title TEXT NOT NULL,
      course_code TEXT NOT NULL DEFAULT 'CERT',
      duration TEXT NOT NULL DEFAULT '3 Months',
      completion_date TEXT NOT NULL,
      grade TEXT NOT NULL DEFAULT 'Completed with Distinction',
      instructor TEXT NOT NULL DEFAULT 'Yoga Acharya Prabhakar Shrivastava',
      file_name TEXT,
      file_mime TEXT,
      file_blob BLOB,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_certificates_user_id ON certificates(user_id);
    CREATE INDEX IF NOT EXISTS idx_certificates_email ON certificates(recipient_email);
    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
  `);

  seedInitialData(db);
  return db;
}

function seedInitialData(db) {
  const existingUserCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (existingUserCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (full_name, email, phone, password_hash, password_salt, role)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const updateCode = db.prepare('UPDATE users SET member_code = ? WHERE id = ?');

    // Demo member account
    const memberPw = hashPassword('Yoga@2026');
    const memberRes = insertUser.run(
      'Ananya Sharma',
      'ananya.sharma@nihyjaipur.in',
      '+91 98290 12345',
      memberPw.hash,
      memberPw.salt,
      'member',
    );
    updateCode.run(generateMemberCode(Number(memberRes.lastInsertRowid)), memberRes.lastInsertRowid);

    // Demo institute admin account
    const adminPw = hashPassword('Admin@2026');
    const adminRes = insertUser.run(
      'Prabhakar Shrivastava',
      'admin@nihyjaipur.in',
      '+91 97999 97772',
      adminPw.hash,
      adminPw.salt,
      'admin',
    );
    updateCode.run(generateMemberCode(Number(adminRes.lastInsertRowid)), adminRes.lastInsertRowid);
  }

  const existingCertCount = db.prepare('SELECT COUNT(*) AS count FROM certificates').get().count;
  if (existingCertCount === 0) {
    const member = db
      .prepare('SELECT id, full_name, email FROM users WHERE email = ?')
      .get('ananya.sharma@nihyjaipur.in');

    const insertCert = db.prepare(`
      INSERT INTO certificates (
        certificate_number,
        user_id,
        recipient_name,
        recipient_email,
        course_title,
        course_code,
        duration,
        completion_date,
        grade,
        instructor
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertCert.run(
      'NIHY-2026-TTC-0041',
      member ? member.id : null,
      member ? member.full_name : 'Ananya Sharma',
      'ananya.sharma@nihyjaipur.in',
      '200 Hours Hatha Yoga Teacher Training Course (TTC)',
      'TTC-200',
      '200 Hours (Residential & Intensive)',
      '2026-10-18',
      'Grade A (Distinction)',
      'Yoga Acharya Prabhakar Shrivastava',
    );

    insertCert.run(
      'NIHY-2026-CRT-0118',
      member ? member.id : null,
      member ? member.full_name : 'Ananya Sharma',
      'ananya.sharma@nihyjaipur.in',
      '3 Months Foundation Certification in Hatha Yoga',
      'CRT-3M',
      '3 Months (90 Sessions)',
      '2026-04-22',
      'First Class with Merit',
      'Yoga Acharya Prabhakar Shrivastava',
    );

    // Unclaimed sample certificate for testing sign-up email linking:
    // Signing up with rohan.mehta@nihyjaipur.in automatically attaches this record.
    insertCert.run(
      'NIHY-2026-PRN-0079',
      null,
      'Rohan Mehta',
      'rohan.mehta@nihyjaipur.in',
      '3 Months Certification in Pranayama & Classical Hatha Yoga',
      'PRN-3M',
      '3 Months (75 Sessions)',
      '2026-08-30',
      'Completed with Distinction',
      'Yoga Acharya Prabhakar Shrivastava',
    );
  }
}

export function sanitizeUser(row, certCount = 0) {
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone || '',
    role: row.role,
    memberCode: row.member_code,
    createdAt: row.created_at,
    certificateCount: certCount,
  };
}

export function claimCertificatesForUser(db, userId, email) {
  const result = db
    .prepare(
      'UPDATE certificates SET user_id = ? WHERE user_id IS NULL AND LOWER(recipient_email) = LOWER(?)',
    )
    .run(userId, email);
  return Number(result.changes || 0);
}
