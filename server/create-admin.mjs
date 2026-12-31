#!/usr/bin/env node
/**
 * CLI helper to create or promote a real admin account in MongoDB.
 *
 * Example:
 *   npm run create-admin -- \
 *     --name "Prabhakar Shrivastava" \
 *     --email "your-admin@example.com" \
 *     --password "YourStrongPassword123" \
 *     --phone "+91 97999 97772"
 */
import 'dotenv/config';
import { closeDatabase, generateMemberCode, getDatabase, hashPassword } from './db.mjs';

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
const email = String(args.email || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = String(args.password || process.env.ADMIN_PASSWORD || '');
const fullName = String(args.name || process.env.ADMIN_NAME || 'Institute Administrator').trim();
const phone = String(args.phone || process.env.ADMIN_PHONE || '').trim();

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
  console.error(
    'Usage: npm run create-admin -- --name "<Name>" --email "<email>" --password "<min 8 chars>" [--phone "+91 ..."]',
  );
  process.exit(1);
}

const db = await getDatabase();
try {
  const existing = await db.collection('users').findOne({ email });
  if (existing) {
    const update = { role: 'admin' };
    if (args.name) update.fullName = fullName;
    if (args.phone) update.phone = phone;
    if (password) {
      if (password.length < 8) {
        console.error('Password must be at least 8 characters long.');
        process.exit(1);
      }
      const { hash, salt } = hashPassword(password);
      update.passwordHash = hash;
      update.passwordSalt = salt;
    }
    await db.collection('users').updateOne({ _id: existing._id }, { $set: update });
    console.log(
      `Updated ${email} as admin${password ? ' (password updated)' : ' (existing password kept)'}.`,
    );
  } else {
    if (password.length < 8) {
      console.error('A password of at least 8 characters is required to create a new admin account.');
      process.exit(1);
    }
    const { hash, salt } = hashPassword(password);
    const memberCode = await generateMemberCode(db);
    await db.collection('users').insertOne({
      fullName,
      email,
      phone,
      passwordHash: hash,
      passwordSalt: salt,
      role: 'admin',
      memberCode,
      createdAt: new Date(),
    });
    console.log(`Created admin account ${email} (${memberCode}) in MongoDB.`);
  }
} finally {
  await closeDatabase();
}
