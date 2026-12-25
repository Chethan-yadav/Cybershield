import crypto from 'node:crypto';
import { config } from '../config.js';

export function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

export function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function sanitizeText(value, maxLen = 2000) {
  return Array.from(String(value ?? ''))
    .filter((c) => {
      const n = c.charCodeAt(0);
      return n === 10 || (n >= 32 && n !== 127);
    })
    .join('')
    .trim()
    .slice(0, maxLen);
}

export function normalizeForFingerprint(text) {
  return sanitizeText(text, 2000).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 300);
}

export function generateIncidentId() {
  return `CS-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export const USN_REGEX = /^1DS\d{2}[A-Z]{2,3}\d{3}$/i;

export function isStrongPassword(pw) {
  return (
    typeof pw === 'string' &&
    pw.length >= 10 &&
    /[a-z]/.test(pw) &&
    /[A-Z]/.test(pw) &&
    /\d/.test(pw) &&
    /[^A-Za-z0-9]/.test(pw)
  );
}

export function detectImageMime(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47)
    return { mime: 'image/png', ext: '.png' };
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff)
    return { mime: 'image/jpeg', ext: '.jpg' };
  if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP')
    return { mime: 'image/webp', ext: '.webp' };
  return null;
}

export function createCaptchaChallenge() {
  const a = crypto.randomInt(2, 19);
  const b = crypto.randomInt(1, 15);
  const op = crypto.randomInt(0, 2) === 0 ? '+' : '-';
  const hi = Math.max(a, b);
  const lo = Math.min(a, b);
  const question = op === '+' ? `What is ${hi} + ${lo}?` : `What is ${hi} - ${lo}?`;
  const answer = op === '+' ? hi + lo : hi - lo;
  const expMs = Date.now() + 300000;
  const nonce = crypto.randomBytes(8).toString('hex');
  const sig = crypto.createHmac('sha256', config.captchaSecret).update(`${answer}:${expMs}:${nonce}`).digest('hex');
  const token = Buffer.from(`${expMs}:${nonce}:${sig}`).toString('base64url');
  return { question, token, expiresAt: expMs };
}

export function verifyCaptchaAnswer(token, userAnswer) {
  if (!token || userAnswer === undefined || userAnswer === null) return false;
  try {
    const [expStr, nonce, sig] = Buffer.from(String(token), 'base64url').toString('utf8').split(':');
    const expMs = Number(expStr);
    if (!Number.isFinite(expMs) || expMs < Date.now() || !nonce || !sig) return false;
    const clean = String(userAnswer).trim();
    if (!/^-?\d{1,3}$/.test(clean)) return false;
    const expected = crypto
      .createHmac('sha256', config.captchaSecret)
      .update(`${Number(clean)}:${expMs}:${nonce}`)
      .digest('hex');
    const ab = Buffer.from(sig, 'hex');
    const bb = Buffer.from(expected, 'hex');
    return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
  } catch {
    return false;
  }
}

export function publicUser(u) {
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    usn: u.usn || null,
    role: u.role,
    status: u.status,
    emailVerified: Boolean(u.emailVerified),
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt || null,
    flaggedReason: u.flaggedReason || null,
  };
}