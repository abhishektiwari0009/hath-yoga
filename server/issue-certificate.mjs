#!/usr/bin/env node
/**
 * CLI helper to issue or attach a course certificate into the MongoDB database.
 *
 * Example:
 *   npm run issue-cert -- \
 *     --name "Member Full Name" \
 *     --email "member@domain.com" \
 *     --course "200 Hours Hatha Yoga TTC" \
 *     --date "2026-12-20" \
 *     --duration "200 Hours" \
 *     --grade "Grade A (Distinction)" \
 *     --code "TTC" \
 *     --file "./path/to/signed-cert.pdf"
 */
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { Binary, closeDatabase, getDatabase } from './db.mjs';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : 'true';
    args[key] = val;
    if (val !== 'true') i += 1;
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const name = args.name?.trim();
const email = args.email?.trim().toLowerCase();
const course = args.course?.trim();
const date = args.date?.trim() || new Date().toISOString().slice(0, 10);
const duration = args.duration?.trim() || '3 Months';
const grade = args.grade?.trim() || 'Completed with Distinction';
const courseCode = (args.code?.trim() || 'CRT').toUpperCase();
const certNo =
  args.number?.trim().toUpperCase() ||
  `NIHY-${date.slice(0, 4)}-${courseCode.slice(0, 4)}-${String(Math.floor(1000 + Math.random() * 9000))}`;
const instructor = args.instructor?.trim() || 'Yoga Acharya Prabhakar Shrivastava';

if (!name || !email || !course) {
  console.error(
    'Usage: npm run issue-cert -- --name "<Name>" --email "<email>" --course "<Course>" [--date YYYY-MM-DD] [--duration "..."] [--grade "..."] [--code TTC] [--number NIHY-...] [--file path.pdf]',
  );
  process.exit(1);
}

let fileBlob = null;
let fileName = null;
let fileMime = null;
let hasFile = false;
if (args.file) {
  const fullPath = path.resolve(args.file);
  if (!fs.existsSync(fullPath)) {
    console.error(`File not found: ${fullPath}`);
    process.exit(1);
  }
  const buf = fs.readFileSync(fullPath);
  fileBlob = new Binary(buf);
  fileName = path.basename(fullPath);
  const ext = path.extname(fileName).toLowerCase();
  fileMime =
    ext === '.png' ? 'image/png' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'application/pdf';
  hasFile = true;
}

const db = await getDatabase();
try {
  const user = await db
    .collection('users')
    .findOne({ email }, { projection: { _id: 1, role: 1 } });

  if (!user) {
    console.error(
      `Cannot issue certificate: ${email} is not registered in MongoDB. Ask the member to sign up first.`,
    );
    process.exit(1);
  }
  if (user.role !== 'member') {
    console.error(
      `Cannot issue certificate: ${email} is an administrator account, not a member account.`,
    );
    process.exit(1);
  }

  await db.collection('certificates').insertOne({
    certificateNumber: certNo,
    userId: user._id,
    recipientName: name,
    recipientEmail: email,
    courseTitle: course,
    courseCode,
    duration,
    completionDate: date,
    grade,
    instructor,
    hasFile,
    fileName,
    fileMime,
    fileBlob,
    createdAt: new Date(),
  });

  console.log(`Issued certificate ${certNo} for ${name} <${email}> (linked to member account).`);
} finally {
  await closeDatabase();
}
