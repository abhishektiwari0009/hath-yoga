import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  claimCertificatesForUser,
  generateMemberCode,
  hashPassword,
  openDatabase,
  sanitizeUser,
  verifyPassword,
} from './db.mjs';
import {
  createSession,
  deleteSession,
  getAuthenticatedUser,
  makeClearSessionCookieHeader,
  makeSessionCookieHeader,
} from './auth.mjs';
import { generateCertificatePdf } from './pdf.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '127.0.0.1';
const MAX_JSON_BYTES = 8 * 1024 * 1024; // allows base64 PDF uploads up to ~5 MB
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const db = openDatabase();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_JSON_BYTES) {
        reject(Object.assign(new Error('Request payload is too large.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Invalid JSON body.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function safeDownloadFilename(name) {
  const cleaned = String(name || 'NIHY-Certificate.pdf')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || 'NIHY-Certificate.pdf';
}

function serializeCertificate(row) {
  return {
    id: row.id,
    certificateNumber: row.certificate_number,
    userId: row.user_id,
    recipientName: row.recipient_name,
    recipientEmail: row.recipient_email,
    courseTitle: row.course_title,
    courseCode: row.course_code,
    duration: row.duration,
    completionDate: row.completion_date,
    grade: row.grade,
    instructor: row.instructor,
    hasUploadedFile: Boolean(row.has_file),
    fileName: row.file_name || null,
    fileMime: row.file_mime || 'application/pdf',
    createdAt: row.created_at,
  };
}

function detectUploadedFileType(buffer) {
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return { mime: 'application/pdf', ext: '.pdf' };
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mime: 'image/png', ext: '.png' };
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  return null;
}

function serveCertificateFile(res, cert, mode) {
  const disposition = mode === 'preview' ? 'inline' : 'attachment';
  if (cert.file_blob && cert.file_blob.length > 0) {
    const filename = safeDownloadFilename(cert.file_name || `${cert.certificate_number}.pdf`);
    const buf = Buffer.from(cert.file_blob);
    res.writeHead(200, {
      'Content-Type': cert.file_mime || 'application/pdf',
      'Content-Length': String(buf.length),
      'Content-Disposition': `${disposition}; filename="${filename}"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(buf);
    return;
  }

  const pdfBuffer = generateCertificatePdf(cert);
  const filename = safeDownloadFilename(`${cert.certificate_number}-${cert.recipient_name}.pdf`);
  res.writeHead(200, {
    'Content-Type': 'application/pdf',
    'Content-Length': String(pdfBuffer.length),
    'Content-Disposition': `${disposition}; filename="${filename}"`,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(pdfBuffer);
}

function serveStaticSpa(req, res, pathname) {
  if (!fs.existsSync(DIST_DIR)) {
    sendJson(res, 404, { error: 'Frontend build not found. Run npm run build first.' });
    return;
  }
  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(DIST_DIR, safePath === '/' ? 'index.html' : safePath);
  if (!filePath.startsWith(DIST_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  const data = fs.readFileSync(filePath);
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(data);
}

export async function handleApi(req, res, url) {
  const { pathname, searchParams } = url;
  const method = req.method || 'GET';

  if (method === 'GET' && pathname === '/api/health') {
    const certCount = db.prepare('SELECT COUNT(*) AS count FROM certificates').get().count;
    const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
    return sendJson(res, 200, {
      ok: true,
      database: 'sqlite',
      users: userCount,
      certificates: certCount,
    });
  }

  // ---------- AUTH ----------
  if (method === 'POST' && pathname === '/api/auth/signup') {
    const body = await readJsonBody(req);
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');

    if (fullName.length < 2) {
      return sendJson(res, 400, { error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!isValidEmail(email)) {
      return sendJson(res, 400, { error: 'Please enter a valid email address.' });
    }
    if (password.length < 8) {
      return sendJson(res, 400, { error: 'Password must be at least 8 characters long.' });
    }

    const exists = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(email);
    if (exists) {
      return sendJson(res, 409, {
        error: 'An account with this email already exists. Please sign in instead.',
      });
    }

    const { hash, salt } = hashPassword(password);
    const insertRes = db
      .prepare(
        `INSERT INTO users (full_name, email, phone, password_hash, password_salt, role)
         VALUES (?, ?, ?, ?, ?, 'member')`,
      )
      .run(fullName, email, phone, hash, salt);

    const userId = Number(insertRes.lastInsertRowid);
    const memberCode = generateMemberCode(userId);
    db.prepare('UPDATE users SET member_code = ? WHERE id = ?').run(memberCode, userId);

    const claimedCount = claimCertificatesForUser(db, userId, email);
    const row = db
      .prepare(
        'SELECT id, full_name, email, phone, role, member_code, created_at FROM users WHERE id = ?',
      )
      .get(userId);

    const { rawToken, maxAgeSeconds } = createSession(db, userId);
    return sendJson(
      res,
      201,
      { user: sanitizeUser(row, claimedCount), linkedCertificates: claimedCount },
      { 'Set-Cookie': makeSessionCookieHeader(rawToken, maxAgeSeconds) },
    );
  }

  if (method === 'POST' && pathname === '/api/auth/login') {
    const body = await readJsonBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!isValidEmail(email) || !password) {
      return sendJson(res, 400, { error: 'Please enter both your email address and password.' });
    }

    const userRow = db
      .prepare(
        `SELECT id, full_name, email, phone, password_hash, password_salt, role, member_code, created_at
         FROM users
         WHERE LOWER(email) = LOWER(?)`,
      )
      .get(email);

    if (!userRow || !verifyPassword(password, userRow.password_hash, userRow.password_salt)) {
      return sendJson(res, 401, { error: 'Invalid email address or password.' });
    }

    claimCertificatesForUser(db, userRow.id, userRow.email);
    const certCount = db
      .prepare(
        `SELECT COUNT(*) AS count FROM certificates
         WHERE user_id = ? OR LOWER(recipient_email) = LOWER(?)`,
      )
      .get(userRow.id, userRow.email).count;

    const { rawToken, maxAgeSeconds } = createSession(db, userRow.id);
    return sendJson(
      res,
      200,
      { user: sanitizeUser(userRow, certCount) },
      { 'Set-Cookie': makeSessionCookieHeader(rawToken, maxAgeSeconds) },
    );
  }

  if (method === 'POST' && pathname === '/api/auth/logout') {
    deleteSession(db, req);
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': makeClearSessionCookieHeader() });
  }

  if (method === 'GET' && pathname === '/api/auth/me') {
    const user = getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 200, { user: null });
    return sendJson(res, 200, { user });
  }

  // ---------- PUBLIC CERTIFICATE VERIFICATION ----------
  if (method === 'GET' && pathname === '/api/certificates/verify') {
    const code = String(searchParams.get('code') || '').trim().toUpperCase();
    if (!code) {
      return sendJson(res, 400, { error: 'Please enter a certificate number.' });
    }
    const row = db
      .prepare(
        `SELECT certificate_number, recipient_name, course_title, course_code, duration, completion_date, grade, instructor
         FROM certificates
         WHERE UPPER(certificate_number) = UPPER(?)`,
      )
      .get(code);

    if (!row) {
      return sendJson(res, 404, { valid: false, error: 'No matching certificate found in the registry.' });
    }

    return sendJson(res, 200, {
      valid: true,
      certificate: {
        certificateNumber: row.certificate_number,
        recipientName: row.recipient_name,
        courseTitle: row.course_title,
        courseCode: row.course_code,
        duration: row.duration,
        completionDate: row.completion_date,
        grade: row.grade,
        instructor: row.instructor,
      },
    });
  }

  // ---------- MEMBER CERTIFICATES ----------
  if (method === 'GET' && pathname === '/api/certificates') {
    const user = getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 401, { error: 'Please sign in to view your certificates.' });

    const rows = db
      .prepare(
        `SELECT
           id, certificate_number, user_id, recipient_name, recipient_email,
           course_title, course_code, duration, completion_date, grade, instructor,
           file_name, file_mime, (file_blob IS NOT NULL AND length(file_blob) > 0) AS has_file,
           created_at
         FROM certificates
         WHERE user_id = ? OR LOWER(recipient_email) = LOWER(?)
         ORDER BY completion_date DESC, id DESC`,
      )
      .all(user.id, user.email);

    return sendJson(res, 200, { certificates: rows.map(serializeCertificate) });
  }

  const downloadMatch = /^\/api\/certificates\/(\d+)\/(download|preview)$/.exec(pathname);
  if (method === 'GET' && downloadMatch) {
    const user = getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 401, { error: 'Please sign in to download this certificate.' });

    const certId = Number(downloadMatch[1]);
    const mode = downloadMatch[2];
    const cert = db
      .prepare(
        `SELECT *
         FROM certificates
         WHERE id = ?`,
      )
      .get(certId);

    if (!cert) return sendJson(res, 404, { error: 'Certificate not found.' });

    const isOwner =
      cert.user_id === user.id ||
      String(cert.recipient_email).toLowerCase() === String(user.email).toLowerCase();
    if (!isOwner && user.role !== 'admin') {
      return sendJson(res, 403, { error: 'You do not have permission to access this certificate.' });
    }

    return serveCertificateFile(res, cert, mode);
  }

  // ---------- ADMIN CERTIFICATE MANAGEMENT ----------
  if (pathname === '/api/admin/certificates' && method === 'GET') {
    const user = getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    if (user.role !== 'admin') return sendJson(res, 403, { error: 'Admin access required.' });

    const rows = db
      .prepare(
        `SELECT
           id, certificate_number, user_id, recipient_name, recipient_email,
           course_title, course_code, duration, completion_date, grade, instructor,
           file_name, file_mime, (file_blob IS NOT NULL AND length(file_blob) > 0) AS has_file,
           created_at
         FROM certificates
         ORDER BY id DESC`,
      )
      .all();

    return sendJson(res, 200, { certificates: rows.map(serializeCertificate) });
  }

  if (pathname === '/api/admin/certificates' && method === 'POST') {
    const user = getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    if (user.role !== 'admin') return sendJson(res, 403, { error: 'Admin access required.' });

    const body = await readJsonBody(req);
    const recipientName = String(body.recipientName || '').trim();
    const recipientEmail = String(body.recipientEmail || '').trim().toLowerCase();
    const courseTitle = String(body.courseTitle || '').trim();
    const courseCode = String(body.courseCode || 'CERT').trim().toUpperCase().slice(0, 12);
    const duration = String(body.duration || '3 Months').trim();
    const completionDate = String(body.completionDate || '').trim();
    const grade = String(body.grade || 'Completed with Distinction').trim();
    const instructor = String(
      body.instructor || 'Yoga Acharya Prabhakar Shrivastava',
    ).trim();
    const certificateNumber = String(body.certificateNumber || '')
      .trim()
      .toUpperCase();

    if (recipientName.length < 2) {
      return sendJson(res, 400, { error: 'Recipient name is required.' });
    }
    if (!isValidEmail(recipientEmail)) {
      return sendJson(res, 400, { error: 'A valid recipient email is required.' });
    }
    if (courseTitle.length < 3) {
      return sendJson(res, 400, { error: 'Course title is required.' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(completionDate)) {
      return sendJson(res, 400, { error: 'Completion date must be in YYYY-MM-DD format.' });
    }

    const finalCertNo =
      certificateNumber ||
      `NIHY-${completionDate.slice(0, 4)}-${courseCode.replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'CRT'}-${String(
        Math.floor(1000 + Math.random() * 9000),
      )}`;

    const dup = db
      .prepare('SELECT id FROM certificates WHERE UPPER(certificate_number) = UPPER(?)')
      .get(finalCertNo);
    if (dup) {
      return sendJson(res, 409, { error: `Certificate number ${finalCertNo} already exists.` });
    }

    let fileBlob = null;
    let fileName = null;
    let fileMime = null;
    if (body.fileDataBase64) {
      const cleaned = String(body.fileDataBase64).replace(/^data:[^;]+;base64,/, '');
      const buf = Buffer.from(cleaned, 'base64');
      if (buf.length === 0 || buf.length > MAX_FILE_BYTES) {
        return sendJson(res, 400, { error: 'Uploaded file must be between 1 byte and 5 MB.' });
      }
      const detected = detectUploadedFileType(buf);
      if (!detected) {
        return sendJson(res, 400, { error: 'Only PDF, PNG, or JPEG certificate files are allowed.' });
      }
      fileBlob = buf;
      fileMime = detected.mime;
      fileName = safeDownloadFilename(body.fileName || `${finalCertNo}${detected.ext}`);
    }

    const matchedUser = db
      .prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)')
      .get(recipientEmail);

    const insertRes = db
      .prepare(
        `INSERT INTO certificates (
           certificate_number, user_id, recipient_name, recipient_email,
           course_title, course_code, duration, completion_date, grade, instructor,
           file_name, file_mime, file_blob
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        finalCertNo,
        matchedUser ? matchedUser.id : null,
        recipientName,
        recipientEmail,
        courseTitle,
        courseCode,
        duration,
        completionDate,
        grade,
        instructor,
        fileName,
        fileMime,
        fileBlob,
      );

    const row = db
      .prepare(
        `SELECT
           id, certificate_number, user_id, recipient_name, recipient_email,
           course_title, course_code, duration, completion_date, grade, instructor,
           file_name, file_mime, (file_blob IS NOT NULL AND length(file_blob) > 0) AS has_file,
           created_at
         FROM certificates
         WHERE id = ?`,
      )
      .get(insertRes.lastInsertRowid);

    return sendJson(res, 201, { certificate: serializeCertificate(row) });
  }

  const deleteMatch = /^\/api\/admin\/certificates\/(\d+)$/.exec(pathname);
  if (deleteMatch && method === 'DELETE') {
    const user = getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    if (user.role !== 'admin') return sendJson(res, 403, { error: 'Admin access required.' });

    const certId = Number(deleteMatch[1]);
    const resDel = db.prepare('DELETE FROM certificates WHERE id = ?').run(certId);
    if (resDel.changes === 0) return sendJson(res, 404, { error: 'Certificate not found.' });
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: 'API endpoint not found.' });
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || `${HOST}:${PORT}`}`);
      if (url.pathname.startsWith('/api/')) {
        await handleApi(req, res, url);
        return;
      }
      serveStaticSpa(req, res, url.pathname);
    } catch (err) {
      const status = err.status || 500;
      const message = status >= 500 ? 'Internal server error.' : err.message;
      if (status >= 500) console.error('[NIHY API error]', err);
      sendJson(res, status, { error: message });
    }
  });

  server.listen(PORT, HOST, () => {
    console.log(`NIHY Certificate Portal server listening on http://${HOST}:${PORT}`);
  });
}
