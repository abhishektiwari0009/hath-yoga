/**
 * Zero-dependency official A4 landscape PDF certificate generator.
 * Produces a standards-compliant PDF 1.4 document with standard Type1 fonts
 * (Helvetica, Times-Roman, Times-Bold, Times-Italic) and institutional vector framing.
 */

const PAGE_W = 841.89; // A4 landscape width (pt)
const PAGE_H = 595.28; // A4 landscape height (pt)

function normalizePdfText(input) {
  return String(input ?? '')
    .replaceAll('—', '-')
    .replaceAll('–', '-')
    .replaceAll('’', "'")
    .replaceAll('‘', "'")
    .replaceAll('“', '"')
    .replaceAll('”', '"')
    .replaceAll('•', '-')
    .replaceAll('·', '-')
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, '');
}

function escapePdfText(input) {
  return normalizePdfText(input)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

// Per-character glyph width estimates (in 1/1000 em) for exact centering & right alignment
// across standard PDF Type1 fonts (Helvetica, Helvetica-Bold, Times-Bold, Times-Italic).
function charWidthUnits(ch, fontKey) {
  const code = ch.charCodeAt(0);
  const isBold = fontKey === 'F2' || fontKey === 'F3';
  const isTimes = fontKey === 'F3' || fontKey === 'F4';

  if (ch === ' ') return isTimes ? 250 : 278;
  if ('iIlj|!.,:;\''.includes(ch)) return isTimes ? (isBold ? 278 : 250) : isBold ? 278 : 222;
  if ('ftr()[]-'.includes(ch)) return isTimes ? 333 : 333;
  if ('mMwW'.includes(ch)) return isTimes ? (isBold ? 833 : 778) : 833;
  if ('@%'.includes(ch)) return 900;

  if (code >= 65 && code <= 90) {
    // Uppercase A-Z
    if (ch === 'I') return isTimes ? 389 : 278;
    if (ch === 'J') return isTimes ? 500 : 556;
    if ('OQCDG'.includes(ch)) return isTimes ? 740 : isBold ? 778 : 722;
    if ('MW'.includes(ch)) return isTimes ? 944 : 889;
    if ('EFLPSTZ'.includes(ch)) return isTimes ? (isBold ? 640 : 600) : isBold ? 667 : 611;
    return isTimes ? (isBold ? 722 : 667) : isBold ? 722 : 667;
  }

  if (code >= 48 && code <= 57) {
    // Digits 0-9
    return isTimes ? 500 : 556;
  }

  if (code >= 97 && code <= 122) {
    // Lowercase a-z
    if ('m w'.includes(ch)) return isTimes ? 778 : 833;
    if (ch === 'l' || ch === 'i' || ch === 'j') return isTimes ? 278 : 250;
    if (ch === 'f' || ch === 'r' || ch === 't') return isTimes ? 333 : 333;
    return isTimes ? (isBold ? 500 : 455) : isBold ? 560 : 525;
  }

  return 500;
}

function measurePdfTextWidth(text, fontSize, fontKey) {
  const safe = String(text ?? '');
  let units = 0;
  for (let i = 0; i < safe.length; i += 1) {
    units += charWidthUnits(safe[i], fontKey);
  }
  return (units / 1000) * fontSize;
}

function drawCenteredText(lines, text, y, fontKey, fontSize, rgb) {
  const clean = normalizePdfText(text);
  const safe = escapePdfText(clean);
  const w = measurePdfTextWidth(clean, fontSize, fontKey);
  const x = Math.max(48, (PAGE_W - w) / 2);
  const [r, g, b] = rgb;
  lines.push(`BT`);
  lines.push(`/${fontKey} ${fontSize} Tf`);
  lines.push(`${r} ${g} ${b} rg`);
  lines.push(`${x.toFixed(2)} ${y.toFixed(2)} Td`);
  lines.push(`(${safe}) Tj`);
  lines.push(`ET`);
}

function drawLeftText(lines, text, x, y, fontKey, fontSize, rgb) {
  const safe = escapePdfText(normalizePdfText(text));
  const [r, g, b] = rgb;
  lines.push(`BT`);
  lines.push(`/${fontKey} ${fontSize} Tf`);
  lines.push(`${r} ${g} ${b} rg`);
  lines.push(`${x.toFixed(2)} ${y.toFixed(2)} Td`);
  lines.push(`(${safe}) Tj`);
  lines.push(`ET`);
}

function drawRightText(lines, text, rightX, y, fontKey, fontSize, rgb) {
  const clean = normalizePdfText(text);
  const w = measurePdfTextWidth(clean, fontSize, fontKey);
  drawLeftText(lines, clean, rightX - w, y, fontKey, fontSize, rgb);
}

function drawRect(lines, x, y, w, h, strokeRgb, lineWidth = 1, fillRgb = null) {
  lines.push('q');
  lines.push(`${lineWidth} w`);
  if (fillRgb) {
    lines.push(`${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg`);
  }
  if (strokeRgb) {
    lines.push(`${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG`);
  }
  lines.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
  if (fillRgb && strokeRgb) lines.push('B');
  else if (fillRgb) lines.push('f');
  else lines.push('S');
  lines.push('Q');
}

function drawLine(lines, x1, y1, x2, y2, strokeRgb, lineWidth = 1) {
  lines.push('q');
  lines.push(`${lineWidth} w`);
  lines.push(`${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG`);
  lines.push(`${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
  lines.push('Q');
}

function drawCircle(lines, cx, cy, r, strokeRgb, lineWidth = 1.2, fillRgb = null) {
  // Cubic bezier circle approximation (k = 0.55228475)
  const k = 0.55228475 * r;
  lines.push('q');
  lines.push(`${lineWidth} w`);
  if (fillRgb) lines.push(`${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg`);
  if (strokeRgb) lines.push(`${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG`);
  lines.push(`${(cx + r).toFixed(2)} ${cy.toFixed(2)} m`);
  lines.push(
    `${(cx + r).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx + k).toFixed(2)} ${(cy + r).toFixed(2)} ${cx.toFixed(2)} ${(cy + r).toFixed(2)} c`,
  );
  lines.push(
    `${(cx - k).toFixed(2)} ${(cy + r).toFixed(2)} ${(cx - r).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx - r).toFixed(2)} ${cy.toFixed(2)} c`,
  );
  lines.push(
    `${(cx - r).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx - k).toFixed(2)} ${(cy - r).toFixed(2)} ${cx.toFixed(2)} ${(cy - r).toFixed(2)} c`,
  );
  lines.push(
    `${(cx + k).toFixed(2)} ${(cy - r).toFixed(2)} ${(cx + r).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx + r).toFixed(2)} ${cy.toFixed(2)} c`,
  );
  if (fillRgb && strokeRgb) lines.push('B');
  else if (fillRgb) lines.push('f');
  else lines.push('S');
  lines.push('Q');
}

function formatReadableDate(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  if (!match) return String(isoDate || '');
  const d = new Date(`${match[1]}-${match[2]}-${match[3]}T00:00:00Z`);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function wrapLines(text, maxChars = 64) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const out = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length > maxChars && current) {
      out.push(current);
      current = w;
    } else {
      current = candidate;
    }
  }
  if (current) out.push(current);
  return out;
}

export function generateCertificatePdf(cert) {
  // Palette normalized to 0..1 matching NIHY website tokens
  const NAVY = [0.043, 0.18, 0.349]; // #0b2e59
  const NAVY_DARK = [0.027, 0.125, 0.247]; // #07203f
  const SAFFRON = [0.851, 0.42, 0.078]; // #d96b14
  const INK = [0.09, 0.125, 0.169]; // #17202b
  const MUTED = [0.29, 0.333, 0.408]; // #4a5568
  const PALE_BG = [0.976, 0.984, 0.992]; // subtle paper tint
  const WHITE = [1, 1, 1];

  const stream = [];

  // Background paper
  drawRect(stream, 0, 0, PAGE_W, PAGE_H, null, 0, WHITE);
  drawRect(stream, 24, 24, PAGE_W - 48, PAGE_H - 48, NAVY, 4, PALE_BG);
  drawRect(stream, 34, 34, PAGE_W - 68, PAGE_H - 68, SAFFRON, 1.5, null);
  drawRect(stream, 40, 40, PAGE_W - 80, PAGE_H - 80, NAVY, 0.75, null);

  // Corner decorative squares
  const corners = [
    [30, 30],
    [PAGE_W - 38, 30],
    [30, PAGE_H - 38],
    [PAGE_W - 38, PAGE_H - 38],
  ];
  for (const [cx, cy] of corners) {
    drawRect(stream, cx, cy, 8, 8, null, 0, SAFFRON);
  }

  // Top institutional banner
  drawRect(stream, 40, PAGE_H - 134, PAGE_W - 80, 94, null, 0, NAVY);
  drawRect(stream, 40, PAGE_H - 138, PAGE_W - 80, 4, null, 0, SAFFRON);

  drawCenteredText(
    stream,
    'NATIONAL INSTITUTE OF HATHA YOGA',
    PAGE_H - 80,
    'F2',
    24,
    WHITE,
    0.58,
  );
  drawCenteredText(
    stream,
    'UNIVERSE YOGA  -  A-30, Swej Farm Road, Sodala, Jaipur, Rajasthan 302019  -  Est. 2015',
    PAGE_H - 104,
    'F1',
    10.5,
    [0.9, 0.925, 0.96],
    0.47,
  );
  drawCenteredText(
    stream,
    'Official Course Completion Record  -  Verify at NIHY Member Portal',
    PAGE_H - 122,
    'F1',
    9.2,
    [0.965, 0.74, 0.52],
    0.45,
  );

  // Certificate heading
  drawCenteredText(
    stream,
    'CERTIFICATE OF COMPLETION',
    PAGE_H - 190,
    'F3',
    28,
    NAVY_DARK,
    0.58,
  );
  drawLine(stream, 230, PAGE_H - 202, PAGE_W - 230, PAGE_H - 202, SAFFRON, 1.5);

  drawCenteredText(
    stream,
    'This is to certify that',
    PAGE_H - 232,
    'F4',
    14,
    MUTED,
    0.43,
  );

  // Recipient Name
  const recipientName = String(cert.recipient_name || 'Member').trim();
  const nameSize = recipientName.length > 26 ? 26 : 32;
  drawCenteredText(
    stream,
    recipientName,
    PAGE_H - 278,
    'F3',
    nameSize,
    NAVY,
    0.52,
  );
  drawLine(stream, 180, PAGE_H - 290, PAGE_W - 180, PAGE_H - 290, [0.78, 0.82, 0.87], 0.9);

  drawCenteredText(
    stream,
    'has successfully completed the prescribed curriculum and practical assessment for the programme',
    PAGE_H - 318,
    'F1',
    12,
    INK,
    0.46,
  );

  // Course Title (wrapped safely)
  const courseLines = wrapLines(cert.course_title || 'Yoga Certification Course', 54);
  let courseY = PAGE_H - 354;
  for (const line of courseLines.slice(0, 2)) {
    drawCenteredText(stream, line, courseY, 'F2', 19, SAFFRON, 0.51);
    courseY -= 24;
  }

  // Details band (Duration, Completion Date, Grade)
  const boxY = 148;
  const boxH = 54;
  drawRect(stream, 90, boxY, PAGE_W - 180, boxH, [0.81, 0.85, 0.89], 0.9, [0.953, 0.965, 0.98]);

  const col1 = 110;
  const col2 = 330;
  const col3 = 550;

  drawLeftText(stream, 'DURATION', col1, boxY + 34, 'F2', 8.5, MUTED);
  drawLeftText(stream, String(cert.duration || 'As Prescribed'), col1, boxY + 16, 'F2', 11, NAVY);

  drawLine(stream, col2 - 20, boxY + 10, col2 - 20, boxY + boxH - 10, [0.81, 0.85, 0.89], 0.8);
  drawLeftText(stream, 'DATE OF COMPLETION', col2, boxY + 34, 'F2', 8.5, MUTED);
  drawLeftText(stream, formatReadableDate(cert.completion_date), col2, boxY + 16, 'F2', 11, NAVY);

  drawLine(stream, col3 - 20, boxY + 10, col3 - 20, boxY + boxH - 10, [0.81, 0.85, 0.89], 0.8);
  drawLeftText(stream, 'RESULT / STANDING', col3, boxY + 34, 'F2', 8.5, MUTED);
  drawLeftText(
    stream,
    String(cert.grade || 'Completed'),
    col3,
    boxY + 16,
    'F2',
    11,
    [0.118, 0.42, 0.263],
  );

  // Footer metadata & signature block
  drawLeftText(stream, 'Certificate No:', 78, 108, 'F1', 9.5, MUTED);
  drawLeftText(stream, cert.certificate_number || 'NIHY-CERT', 78, 92, 'F2', 11, NAVY);
  drawLeftText(stream, `Registered Email: ${cert.recipient_email || ''}`, 78, 74, 'F1', 8.5, MUTED);

  // Institutional seal circle in center
  drawCircle(stream, PAGE_W / 2, 92, 34, SAFFRON, 1.5, [0.996, 0.96, 0.92]);
  drawCircle(stream, PAGE_W / 2, 92, 29, NAVY, 0.8, null);
  drawCenteredText(stream, 'NIHY', 95, 'F2', 11, NAVY, 0.62);
  drawCenteredText(stream, 'JAIPUR', 82, 'F1', 7.5, SAFFRON, 0.56);
  drawCenteredText(stream, 'EST. 2015', 71, 'F1', 6.5, MUTED, 0.52);

  // Signature block on right
  drawLine(stream, PAGE_W - 290, 96, PAGE_W - 78, 96, NAVY, 1);
  drawRightText(
    stream,
    cert.instructor || 'Yoga Acharya Prabhakar Shrivastava',
    PAGE_W - 78,
    79,
    'F2',
    10.5,
    NAVY,
    0.47,
  );
  drawRightText(
    stream,
    'Founder & Principal Yoga Acharya',
    PAGE_W - 78,
    65,
    'F1',
    9,
    MUTED,
    0.45,
  );

  const content = stream.join('\n');
  const contentBuf = Buffer.from(content, 'latin1');

  const objects = [];
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  objects.push(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R /F4 7 0 R >> >> /Contents 8 0 R >>\nendobj\n`,
  );
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n');
  objects.push('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n');
  objects.push('6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>\nendobj\n');
  objects.push('7 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic /Encoding /WinAnsiEncoding >>\nendobj\n');
  objects.push(
    `8 0 obj\n<< /Length ${contentBuf.length} >>\nstream\n${content}\nendstream\nendobj\n`,
  );

  const header = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const chunks = [Buffer.from(header, 'latin1')];
  const offsets = [0];
  let byteOffset = chunks[0].length;

  for (const obj of objects) {
    offsets.push(byteOffset);
    const buf = Buffer.from(obj, 'latin1');
    chunks.push(buf);
    byteOffset += buf.length;
  }

  const xrefOffset = byteOffset;
  let xref = `xref\n0 ${objects.length + 1}\n`;
  xref += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i += 1) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  chunks.push(Buffer.from(xref, 'latin1'));
  return Buffer.concat(chunks);
}
