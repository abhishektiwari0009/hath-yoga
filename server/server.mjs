import 'dotenv/config';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  Binary,
  claimCertificatesForUser,
  closeDatabase,
  countCertificatesForUser,
  generateMemberCode,
  getDatabase,
  hashPassword,
  sanitizeUser,
  toNodeBuffer,
  toObjectId,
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
const HOST =
  process.env.HOST ||
  (process.env.PORT || process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
const MAX_JSON_BYTES = 8 * 1024 * 1024; // allows base64 PDF/image uploads up to ~5 MB
const MAX_FILE_BYTES = 5 * 1024 * 1024;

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
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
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

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function maskEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  const atIdx = clean.indexOf('@');
  if (atIdx === -1) return '';
  const local = clean.slice(0, atIdx);
  const domain = clean.slice(atIdx + 1);
  let maskedLocal;
  if (local.length <= 1) maskedLocal = '*';
  else if (local.length <= 3) maskedLocal = `${local[0]}***`;
  else maskedLocal = `${local.slice(0, 2)}***`;
  return `${maskedLocal}@${domain}`;
}

function maskPhone(phone) {
  const raw = String(phone || '').trim();
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 0) return '';
  if (digits.length <= 4) {
    return `${'*'.repeat(Math.max(1, digits.length - 1))}${digits.slice(-1)}`;
  }
  const hasPlus = raw.startsWith('+');
  // Preserve country code if present (e.g. +91 for 12-digit Indian number)
  if (hasPlus && digits.length > 10) {
    const cc = digits.slice(0, digits.length - 10);
    const local = digits.slice(-10);
    return `+${cc} ${local.slice(0, 2)}${'*'.repeat(local.length - 4)}${local.slice(-2)}`;
  }
  return `${digits.slice(0, 2)}${'*'.repeat(digits.length - 4)}${digits.slice(-2)}`;
}

const ENROLLMENT_STATUSES = new Set(['Active', 'Completed', 'Paused']);

function serializeEnrollment(doc, member = null) {
  return {
    id: String(doc._id),
    userId: String(doc.userId),
    memberName: member?.fullName || doc.memberName || '',
    memberEmail: member?.email || doc.memberEmail || '',
    memberCode: member?.memberCode || '',
    courseTitle: doc.courseTitle,
    courseCode: doc.courseCode || '',
    batch: doc.batch || '',
    enrolledDate: doc.enrolledDate,
    status: doc.status || 'Active',
    notes: doc.notes || '',
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt,
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : doc.updatedAt,
  };
}

function serializeCertificate(doc) {
  const hasFile = Boolean(doc.hasFile || (doc.fileBlob && toNodeBuffer(doc.fileBlob)?.length > 0));
  return {
    id: String(doc._id),
    certificateNumber: doc.certificateNumber,
    userId: doc.userId ? String(doc.userId) : null,
    recipientName: doc.recipientName,
    recipientEmail: doc.recipientEmail,
    courseTitle: doc.courseTitle,
    courseCode: doc.courseCode,
    duration: doc.duration,
    completionDate: doc.completionDate,
    grade: doc.grade,
    instructor: doc.instructor,
    hasUploadedFile: hasFile,
    fileName: doc.fileName || null,
    fileMime: doc.fileMime || 'application/pdf',
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt,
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
  const storedBuf = toNodeBuffer(cert.fileBlob);

  if (storedBuf && storedBuf.length > 0) {
    const filename = safeDownloadFilename(cert.fileName || `${cert.certificateNumber}.pdf`);
    res.writeHead(200, {
      'Content-Type': cert.fileMime || 'application/pdf',
      'Content-Length': String(storedBuf.length),
      'Content-Disposition': `${disposition}; filename="${filename}"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(storedBuf);
    return;
  }

  const pdfBuffer = generateCertificatePdf({
    certificate_number: cert.certificateNumber,
    recipient_name: cert.recipientName,
    recipient_email: cert.recipientEmail,
    course_title: cert.courseTitle,
    duration: cert.duration,
    completion_date: cert.completionDate,
    grade: cert.grade,
    instructor: cert.instructor,
  });
  const filename = safeDownloadFilename(`${cert.certificateNumber}-${cert.recipientName}.pdf`);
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
  let filePath = path.resolve(DIST_DIR, safePath === '/' || safePath === '\\' ? 'index.html' : safePath.replace(/^[/\\]+/, ''));
  if (filePath !== DIST_DIR && !filePath.startsWith(DIST_DIR + path.sep)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  const relPath = path.relative(DIST_DIR, filePath).replace(/\\/g, '/');
  let cacheControl = 'public, max-age=3600';
  if (relPath === 'index.html') cacheControl = 'no-cache';
  else if (relPath.startsWith('assets/')) cacheControl = 'public, max-age=31536000, immutable';
  else if (relPath.startsWith('img/')) cacheControl = 'public, max-age=86400';

  const data = fs.readFileSync(filePath);
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Content-Length': String(data.length),
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(data);
}

export async function handleApi(req, res, url) {
  const { pathname, searchParams } = url;
  const method = req.method || 'GET';
  const db = await getDatabase();

  if ((method === 'GET' || method === 'HEAD') && pathname === '/api/health') {
    const [certCount, userCount] = await Promise.all([
      db.collection('certificates').countDocuments(),
      db.collection('users').countDocuments(),
    ]);
    if (method === 'HEAD') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end();
      return;
    }
    return sendJson(res, 200, {
      ok: true,
      database: 'mongodb',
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

    const exists = await db.collection('users').findOne({ email }, { projection: { _id: 1 } });
    if (exists) {
      return sendJson(res, 409, {
        error: 'An account with this email already exists. Please sign in instead.',
      });
    }

    const { hash, salt } = hashPassword(password);
    const memberCode = await generateMemberCode(db);
    const newUserDoc = {
      fullName,
      email,
      phone,
      passwordHash: hash,
      passwordSalt: salt,
      role: 'member',
      memberCode,
      createdAt: new Date(),
    };

    let insertRes;
    try {
      insertRes = await db.collection('users').insertOne(newUserDoc);
    } catch (err) {
      if (err?.code === 11000) {
        return sendJson(res, 409, {
          error: 'An account with this email already exists. Please sign in instead.',
        });
      }
      throw err;
    }

    const claimedCount = await claimCertificatesForUser(db, insertRes.insertedId, email);
    const totalCerts = await countCertificatesForUser(db, insertRes.insertedId, email);
    const { rawToken, maxAgeSeconds } = await createSession(db, insertRes.insertedId);

    return sendJson(
      res,
      201,
      {
        user: sanitizeUser({ ...newUserDoc, _id: insertRes.insertedId }, totalCerts),
        linkedCertificates: claimedCount,
      },
      { 'Set-Cookie': makeSessionCookieHeader(rawToken, maxAgeSeconds, req) },
    );
  }

  if (method === 'POST' && pathname === '/api/auth/login') {
    const body = await readJsonBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!isValidEmail(email) || !password) {
      return sendJson(res, 400, { error: 'Please enter both your email address and password.' });
    }

    const userDoc = await db.collection('users').findOne({ email });
    if (!userDoc || !verifyPassword(password, userDoc.passwordHash, userDoc.passwordSalt)) {
      return sendJson(res, 401, { error: 'Invalid email address or password.' });
    }

    await claimCertificatesForUser(db, userDoc._id, userDoc.email);
    const certCount = await countCertificatesForUser(db, userDoc._id, userDoc.email);
    const { rawToken, maxAgeSeconds } = await createSession(db, userDoc._id);

    return sendJson(
      res,
      200,
      { user: sanitizeUser(userDoc, certCount) },
      { 'Set-Cookie': makeSessionCookieHeader(rawToken, maxAgeSeconds, req) },
    );
  }

  if (method === 'POST' && pathname === '/api/auth/logout') {
    await deleteSession(db, req);
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': makeClearSessionCookieHeader(req) });
  }

  if (method === 'GET' && pathname === '/api/auth/me') {
    const user = await getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 200, { user: null });
    return sendJson(res, 200, { user });
  }

  // ---------- PUBLIC CERTIFICATE VERIFICATION ----------
  if (method === 'GET' && pathname === '/api/certificates/verify') {
    const code = String(searchParams.get('code') || '').trim().toUpperCase();
    if (!code) {
      return sendJson(res, 400, { error: 'Please enter a certificate number.' });
    }
    const doc = await db.collection('certificates').findOne(
      { certificateNumber: code },
      {
        projection: {
          certificateNumber: 1,
          userId: 1,
          recipientName: 1,
          recipientEmail: 1,
          courseTitle: 1,
          courseCode: 1,
          duration: 1,
          completionDate: 1,
          grade: 1,
          instructor: 1,
        },
      },
    );

    if (!doc) {
      return sendJson(res, 404, {
        valid: false,
        error: 'No matching certificate found in the registry.',
      });
    }

    // Authorize against the registered member record in MongoDB
    const member = doc.userId
      ? await db.collection('users').findOne(
          { _id: doc.userId, role: 'member' },
          { projection: { fullName: 1, email: 1, phone: 1, memberCode: 1 } },
        )
      : await db.collection('users').findOne(
          { email: String(doc.recipientEmail || '').toLowerCase(), role: 'member' },
          { projection: { fullName: 1, email: 1, phone: 1, memberCode: 1 } },
        );

    if (!member) {
      return sendJson(res, 404, {
        valid: false,
        error: 'No authorized registered member record found for this certificate.',
      });
    }

    return sendJson(res, 200, {
      valid: true,
      certificate: {
        certificateNumber: doc.certificateNumber,
        recipientName: member.fullName || doc.recipientName,
        memberCode: member.memberCode || '',
        maskedEmail: maskEmail(member.email),
        maskedPhone: maskPhone(member.phone),
        courseTitle: doc.courseTitle,
        courseCode: doc.courseCode,
        duration: doc.duration,
        completionDate: doc.completionDate,
        grade: doc.grade,
        instructor: doc.instructor,
      },
    });
  }

  // ---------- MEMBER ENROLLED COURSES ----------
  if (method === 'GET' && pathname === '/api/enrollments') {
    const user = await getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 401, { error: 'Please sign in to view your enrolled courses.' });
    if (user.role === 'admin') {
      return sendJson(res, 403, {
        error: 'Administrator accounts do not have course enrollments. Use the Admin Panel to manage members.',
      });
    }

    const docs = await db
      .collection('enrollments')
      .find({ userId: toObjectId(user.id) })
      .sort({ enrolledDate: -1, createdAt: -1 })
      .toArray();

    return sendJson(res, 200, {
      enrollments: docs.map((d) => serializeEnrollment(d, user)),
    });
  }

  // ---------- MEMBER CERTIFICATES ----------
  if (method === 'GET' && pathname === '/api/certificates') {
    const user = await getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 401, { error: 'Please sign in to view your certificates.' });
    if (user.role === 'admin') {
      return sendJson(res, 403, {
        error: 'Administrator accounts do not have personal certificates. Use the Admin Panel to manage members.',
      });
    }

    const userOid = toObjectId(user.id);
    const docs = await db
      .collection('certificates')
      .find(
        { $or: [{ userId: userOid }, { recipientEmail: user.email.toLowerCase() }] },
        { projection: { fileBlob: 0 } },
      )
      .sort({ completionDate: -1, createdAt: -1 })
      .toArray();

    return sendJson(res, 200, { certificates: docs.map(serializeCertificate) });
  }

  const downloadMatch = /^\/api\/certificates\/([^/]+)\/(download|preview)$/.exec(pathname);
  if (method === 'GET' && downloadMatch) {
    const user = await getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 401, { error: 'Please sign in to download this certificate.' });

    const certOid = toObjectId(downloadMatch[1]);
    if (!certOid) return sendJson(res, 404, { error: 'Certificate not found.' });

    const mode = downloadMatch[2];
    const cert = await db.collection('certificates').findOne({ _id: certOid });
    if (!cert) return sendJson(res, 404, { error: 'Certificate not found.' });

    const isOwner =
      (cert.userId && String(cert.userId) === user.id) ||
      String(cert.recipientEmail).toLowerCase() === String(user.email).toLowerCase();
    if (!isOwner && user.role !== 'admin') {
      return sendJson(res, 403, { error: 'You do not have permission to access this certificate.' });
    }

    return serveCertificateFile(res, cert, mode);
  }

  // ---------- ADMIN: REGISTERED MEMBERS ----------
  if (pathname === '/api/admin/users' && method === 'GET') {
    const user = await getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    if (user.role !== 'admin') return sendJson(res, 403, { error: 'Admin access required.' });

    const q = String(searchParams.get('q') || '').trim();
    const filter = q
      ? {
          role: 'member',
          $or: [
            { fullName: { $regex: escapeRegex(q), $options: 'i' } },
            { email: { $regex: escapeRegex(q), $options: 'i' } },
            { memberCode: { $regex: escapeRegex(q), $options: 'i' } },
          ],
        }
      : { role: 'member' };

    const users = await db
      .collection('users')
      .find(filter, { projection: { passwordHash: 0, passwordSalt: 0 } })
      .sort({ createdAt: -1 })
      .toArray();

    const [certCounts, enrollmentDocs] = await Promise.all([
      db
        .collection('certificates')
        .aggregate([
          {
            $group: {
              _id: { $toLower: '$recipientEmail' },
              count: { $sum: 1 },
            },
          },
        ])
        .toArray(),
      db
        .collection('enrollments')
        .find({}, { projection: { userId: 1, courseTitle: 1, status: 1 } })
        .sort({ createdAt: -1 })
        .toArray(),
    ]);

    const countByEmail = new Map(certCounts.map((entry) => [entry._id, entry.count]));
    const enrollmentsByUser = new Map();
    for (const en of enrollmentDocs) {
      const key = String(en.userId);
      if (!enrollmentsByUser.has(key)) enrollmentsByUser.set(key, []);
      enrollmentsByUser.get(key).push({
        courseTitle: en.courseTitle,
        status: en.status || 'Active',
      });
    }

    const result = users.map((u) => {
      const base = sanitizeUser(u, countByEmail.get(String(u.email).toLowerCase()) || 0);
      return {
        ...base,
        enrolledCourses: enrollmentsByUser.get(String(u._id)) || [],
      };
    });

    return sendJson(res, 200, { users: result });
  }

  // ---------- ADMIN: COURSE ENROLLMENTS ----------
  if (pathname === '/api/admin/enrollments' && method === 'GET') {
    const user = await getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    if (user.role !== 'admin') return sendJson(res, 403, { error: 'Admin access required.' });

    const q = String(searchParams.get('q') || '').trim().toLowerCase();
    const [enrollmentDocs, members] = await Promise.all([
      db.collection('enrollments').find({}).sort({ enrolledDate: -1, createdAt: -1 }).toArray(),
      db
        .collection('users')
        .find({ role: 'member' }, { projection: { fullName: 1, email: 1, memberCode: 1 } })
        .toArray(),
    ]);

    const memberById = new Map(members.map((m) => [String(m._id), m]));
    let list = enrollmentDocs
      .map((doc) => serializeEnrollment(doc, memberById.get(String(doc.userId)) || null))
      .filter((en) => en.memberEmail);

    if (q) {
      list = list.filter(
        (en) =>
          en.memberName.toLowerCase().includes(q) ||
          en.memberEmail.toLowerCase().includes(q) ||
          en.memberCode.toLowerCase().includes(q) ||
          en.courseTitle.toLowerCase().includes(q) ||
          en.batch.toLowerCase().includes(q),
      );
    }

    return sendJson(res, 200, { enrollments: list });
  }

  if (pathname === '/api/admin/enrollments' && method === 'POST') {
    const user = await getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    if (user.role !== 'admin') return sendJson(res, 403, { error: 'Admin access required.' });

    const body = await readJsonBody(req);
    const memberEmail = String(body.memberEmail || '').trim().toLowerCase();
    const courseTitle = String(body.courseTitle || '').trim();
    const courseCode = String(body.courseCode || '').trim().toUpperCase().slice(0, 16);
    const batch = String(body.batch || '').trim();
    const enrolledDate =
      String(body.enrolledDate || '').trim() || new Date().toISOString().slice(0, 10);
    const status = String(body.status || 'Active').trim();
    const notes = String(body.notes || '').trim();

    if (!isValidEmail(memberEmail)) {
      return sendJson(res, 400, { error: 'Please enter a valid registered member email.' });
    }
    if (courseTitle.length < 2) {
      return sendJson(res, 400, { error: 'Please select or enter a course title.' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(enrolledDate)) {
      return sendJson(res, 400, { error: 'Enrolment date must be in YYYY-MM-DD format.' });
    }
    if (!ENROLLMENT_STATUSES.has(status)) {
      return sendJson(res, 400, { error: 'Status must be Active, Completed, or Paused.' });
    }

    const member = await db
      .collection('users')
      .findOne({ email: memberEmail }, { projection: { _id: 1, fullName: 1, email: 1, memberCode: 1, role: 1 } });

    if (!member) {
      return sendJson(res, 400, {
        error: 'This email is not registered on the website. The member must sign up first.',
      });
    }
    if (member.role !== 'member') {
      return sendJson(res, 400, {
        error: 'Courses can only be assigned to registered member accounts, not administrators.',
      });
    }

    const now = new Date();
    const doc = {
      userId: member._id,
      memberName: member.fullName,
      memberEmail: member.email,
      courseTitle,
      courseCode,
      batch,
      enrolledDate,
      status,
      notes,
      createdAt: now,
      updatedAt: now,
    };
    const insertRes = await db.collection('enrollments').insertOne(doc);
    return sendJson(res, 201, {
      enrollment: serializeEnrollment({ ...doc, _id: insertRes.insertedId }, member),
    });
  }

  const enrollmentItemMatch = /^\/api\/admin\/enrollments\/([^/]+)$/.exec(pathname);
  if (enrollmentItemMatch && method === 'PATCH') {
    const user = await getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    if (user.role !== 'admin') return sendJson(res, 403, { error: 'Admin access required.' });

    const enOid = toObjectId(enrollmentItemMatch[1]);
    if (!enOid) return sendJson(res, 404, { error: 'Enrollment not found.' });

    const body = await readJsonBody(req);
    const update = { updatedAt: new Date() };
    if (body.status !== undefined) {
      const s = String(body.status).trim();
      if (!ENROLLMENT_STATUSES.has(s)) {
        return sendJson(res, 400, { error: 'Status must be Active, Completed, or Paused.' });
      }
      update.status = s;
    }
    if (body.courseTitle !== undefined) {
      const t = String(body.courseTitle).trim();
      if (t.length < 2) return sendJson(res, 400, { error: 'Course title is required.' });
      update.courseTitle = t;
    }
    if (body.courseCode !== undefined) {
      update.courseCode = String(body.courseCode).trim().toUpperCase().slice(0, 16);
    }
    if (body.batch !== undefined) update.batch = String(body.batch).trim();
    if (body.notes !== undefined) update.notes = String(body.notes).trim();
    if (body.enrolledDate !== undefined) {
      const d = String(body.enrolledDate).trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) {
        return sendJson(res, 400, { error: 'Enrolment date must be in YYYY-MM-DD format.' });
      }
      update.enrolledDate = d;
    }

    const updated = await db
      .collection('enrollments')
      .findOneAndUpdate({ _id: enOid }, { $set: update }, { returnDocument: 'after' });
    if (!updated) return sendJson(res, 404, { error: 'Enrollment not found.' });

    const member = await db
      .collection('users')
      .findOne({ _id: updated.userId }, { projection: { fullName: 1, email: 1, memberCode: 1 } });

    return sendJson(res, 200, { enrollment: serializeEnrollment(updated, member) });
  }

  if (enrollmentItemMatch && method === 'DELETE') {
    const user = await getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    if (user.role !== 'admin') return sendJson(res, 403, { error: 'Admin access required.' });

    const enOid = toObjectId(enrollmentItemMatch[1]);
    if (!enOid) return sendJson(res, 404, { error: 'Enrollment not found.' });

    const delRes = await db.collection('enrollments').deleteOne({ _id: enOid });
    if (delRes.deletedCount === 0) return sendJson(res, 404, { error: 'Enrollment not found.' });
    return sendJson(res, 200, { ok: true });
  }

  const deleteUserMatch = /^\/api\/admin\/users\/([^/]+)$/.exec(pathname);
  if (deleteUserMatch && method === 'DELETE') {
    const user = await getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    if (user.role !== 'admin') return sendJson(res, 403, { error: 'Admin access required.' });

    const memberOid = toObjectId(deleteUserMatch[1]);
    if (!memberOid) return sendJson(res, 404, { error: 'Member not found.' });

    const target = await db.collection('users').findOne(
      { _id: memberOid },
      { projection: { role: 1, email: 1 } },
    );
    if (!target) return sendJson(res, 404, { error: 'Member not found.' });
    if (target.role === 'admin') {
      return sendJson(res, 400, { error: 'Administrator accounts cannot be deleted here.' });
    }

    await Promise.all([
      db.collection('users').deleteOne({ _id: memberOid }),
      db.collection('sessions').deleteMany({ userId: memberOid }),
      db.collection('enrollments').deleteMany({ userId: memberOid }),
      db.collection('certificates').updateMany({ userId: memberOid }, { $set: { userId: null } }),
    ]);

    return sendJson(res, 200, { ok: true });
  }

  // ---------- ADMIN: CERTIFICATE MANAGEMENT ----------
  if (pathname === '/api/admin/certificates' && method === 'GET') {
    const user = await getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    if (user.role !== 'admin') return sendJson(res, 403, { error: 'Admin access required.' });

    const q = String(searchParams.get('q') || '').trim();
    const filter = q
      ? {
          $or: [
            { certificateNumber: { $regex: escapeRegex(q), $options: 'i' } },
            { recipientName: { $regex: escapeRegex(q), $options: 'i' } },
            { recipientEmail: { $regex: escapeRegex(q), $options: 'i' } },
            { courseTitle: { $regex: escapeRegex(q), $options: 'i' } },
          ],
        }
      : {};

    const docs = await db
      .collection('certificates')
      .find(filter, { projection: { fileBlob: 0 } })
      .sort({ createdAt: -1 })
      .toArray();

    return sendJson(res, 200, { certificates: docs.map(serializeCertificate) });
  }

  if (pathname === '/api/admin/certificates' && method === 'POST') {
    const user = await getAuthenticatedUser(db, req);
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
    const instructor = String(body.instructor || 'Yoga Acharya Prabhakar Shrivastava').trim();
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

    const dup = await db
      .collection('certificates')
      .findOne({ certificateNumber: finalCertNo }, { projection: { _id: 1 } });
    if (dup) {
      return sendJson(res, 409, { error: `Certificate number ${finalCertNo} already exists.` });
    }

    let fileBlob = null;
    let fileName = null;
    let fileMime = null;
    let hasFile = false;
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
      fileBlob = new Binary(buf);
      fileMime = detected.mime;
      fileName = safeDownloadFilename(body.fileName || `${finalCertNo}${detected.ext}`);
      hasFile = true;
    }

    const matchedUser = await db
      .collection('users')
      .findOne({ email: recipientEmail }, { projection: { _id: 1, role: 1, fullName: 1 } });

    if (!matchedUser) {
      return sendJson(res, 400, {
        error:
          'This email is not registered on the website. The member must sign up first before a certificate can be uploaded.',
      });
    }

    if (matchedUser.role !== 'member') {
      return sendJson(res, 400, {
        error:
          'Certificates can only be issued to registered member accounts, not administrator accounts.',
      });
    }

    const newCertDoc = {
      certificateNumber: finalCertNo,
      userId: matchedUser._id,
      recipientName,
      recipientEmail,
      courseTitle,
      courseCode,
      duration,
      completionDate,
      grade,
      instructor,
      hasFile,
      fileName,
      fileMime,
      fileBlob,
      createdAt: new Date(),
    };

    const insertRes = await db.collection('certificates').insertOne(newCertDoc);
    return sendJson(res, 201, {
      certificate: serializeCertificate({ ...newCertDoc, _id: insertRes.insertedId, fileBlob: null }),
    });
  }

  const deleteMatch = /^\/api\/admin\/certificates\/([^/]+)$/.exec(pathname);
  if (deleteMatch && method === 'DELETE') {
    const user = await getAuthenticatedUser(db, req);
    if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
    if (user.role !== 'admin') return sendJson(res, 403, { error: 'Admin access required.' });

    const certOid = toObjectId(deleteMatch[1]);
    if (!certOid) return sendJson(res, 404, { error: 'Certificate not found.' });

    const resDel = await db.collection('certificates').deleteOne({ _id: certOid });
    if (resDel.deletedCount === 0) return sendJson(res, 404, { error: 'Certificate not found.' });
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: 'API endpoint not found.' });
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  (async () => {
    try {
      const db = await getDatabase();
      console.log(`[NIHY] Connected to MongoDB database "${db.databaseName}"`);
    } catch (err) {
      console.error('[NIHY] Failed to connect to MongoDB:', err.message);
      process.exit(1);
    }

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

    const shutdown = (signal) => {
      console.log(`[NIHY] Received ${signal}, shutting down gracefully...`);
      server.close(async () => {
        try {
          await closeDatabase();
        } finally {
          process.exit(0);
        }
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  })();
}
