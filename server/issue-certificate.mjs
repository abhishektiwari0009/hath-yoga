#!/usr/bin/env node
/**
 * CLI helper to issue or attach a course certificate into the SQLite database.
 *
 * Example:
 *   node server/issue-certificate.mjs \
 *     --name "Priya Verma" \
 *     --email "priya.verma@example.com" \
 *     --course "200 Hours Hatha Yoga TTC" \
 *     --date "2026-12-20" \
 *     --duration "200 Hours" \
 *     --grade "Grade A (Distinction)" \
 *     --code "TTC" \
 *     --file "./path/to/signed-cert.pdf"
 */
import fs from 'node:fs';
import path from 'node:path';
import { openDatabase } from './db.mjs';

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
    'Usage: node server/issue-certificate.mjs --name "<Name>" --email "<email>" --course "<Course>" [--date YYYY-MM-DD] [--duration "..."] [--grade "..."] [--code TTC] [--number NIHY-...] [--file path.pdf]',
  );
  process.exit(1);
}

let fileBlob = null;
let fileName = null;
let fileMime = null;
if (args.file) {
  const fullPath = path.resolve(args.file);
  if (!fs.existsSync(fullPath)) {
    console.error(`File not found: ${fullPath}`);
    process.exit(1);
  }
  fileBlob = fs.readFileSync(fullPath);
  fileName = path.basename(fullPath);
  const ext = path.extname(fileName).toLowerCase();
  fileMime =
    ext === '.png' ? 'image/png' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'application/pdf';
}

const db = openDatabase();
const user = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(email);

db.prepare(
  `INSERT INTO certificates (
     certificate_number, user_id, recipient_name, recipient_email,
     course_title, course_code, duration, completion_date, grade, instructor,
     file_name, file_mime, file_blob
   ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
).run(
  certNo,
  user ? user.id : null,
  name,
  email,
  course,
  courseCode,
  duration,
  date,
  grade,
  instructor,
  fileName,
  fileMime,
  fileBlob,
);

console.log(`Issued certificate ${certNo} for ${name} <${email}> (${user ? 'linked to existing member' : 'will auto-link on sign up'}).`);
