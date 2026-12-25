import express from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config.js';
import { readDB, updateDB } from '../db/store.js';
import {
  createCaptchaChallenge,
  verifyCaptchaAnswer,
  isStrongPassword,
  USN_REGEX,
  randomToken,
  sha256,
  sanitizeText,
  publicUser,
} from '../utils/security.js';
import { requireAuth, requireCsrfHeader } from '../middleware/auth.js';

const router = express.Router();
const skipVerify = process.env.SKIP_EMAIL_VERIFICATION === 'true';

const authLimiter = rateLimit({
  windowMs: 900000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Wait 15 minutes.' },
});

const adminLoginLimiter = rateLimit({
  windowMs: 900000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many administrator login attempts. Wait 15 minutes.' },
});

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  usn: z.string().trim().regex(USN_REGEX, 'Enter a valid USN (26UGDS followed by 4 digits, e.g., 26UGDS0001).'),
  password: z.string().min(10).max(128),
  confirmPassword: z.string().min(10).max(128),
  captchaToken: z.string().min(1),
  captchaAnswer: z.union([z.string(), z.number()]),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(1).max(128),
});

const DUMMY_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEeO7b1R7kN7f8W7P8y3F0t2s6p4Q5n9M1K';

function issueCookie(res, user) {
  const token = jwt.sign(
    { sub: user.id, role: user.role, tv: user.tokenVersion || 1, jti: crypto.randomUUID() },
    config.jwtSecret,
    { algorithm: 'HS256', expiresIn: config.jwtExpiresIn }
  );
  res.cookie(config.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd,
    maxAge: 14400000,
    path: '/',
  });
}

function logAudit(db, entry) {
  db.auditLogs.unshift({
    id: crypto.randomUUID(),
    actorId: entry.actorId || null,
    actorEmail: entry.actorEmail || 'system',
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId || null,
    details: sanitizeText(entry.details, 500),
    createdAt: new Date().toISOString(),
  });
  db.auditLogs = db.auditLogs.slice(0, 500);
}

const failedLogins = new Map();

function checkLockout(k) {
  const r = failedLogins.get(k);
  if (!r) return false;
  if (r.until && r.until > Date.now()) return true;
  if (r.until && r.until <= Date.now()) failedLogins.delete(k);
  return false;
}

function recordFail(k) {
  const r = failedLogins.get(k) || { count: 0, until: 0 };
  r.count += 1;
  if (r.count >= 5) r.until = Date.now() + 600000;
  failedLogins.set(k, r);
}

router.get('/captcha', (_req, res) => res.json(createCaptchaChallenge()));
router.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

router.post('/register', authLimiter, requireCsrfHeader, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration details.' });
  }
  const { fullName, email, usn, password, confirmPassword, captchaToken, captchaAnswer } = parsed.data;
  if (!verifyCaptchaAnswer(captchaToken, captchaAnswer)) {
    return res.status(400).json({ error: 'CAPTCHA verification failed.' });
  }
  if (password !== confirmPassword) return res.status(400).json({ error: 'Passwords do not match.' });
  if (!isStrongPassword(password)) {
    return res.status(400).json({ error: 'Password must be 10+ chars with uppercase, lowercase, number, and symbol.' });
  }
  const normalizedEmail = email.toLowerCase();
  const normalizedUsn = usn.toUpperCase();
  if (!normalizedEmail.endsWith('@dsce.edu.in') && !normalizedEmail.endsWith('.edu.in')) {
    return res.status(400).json({ error: 'Use your college email address (e.g., name@dsce.edu.in).' });
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const rawToken = randomToken(24);
  const userId = crypto.randomUUID();
  const out = await updateDB((db) => {
    if (db.users.some((u) => u.email === normalizedEmail)) return { error: 'Email already registered.' };
    if (db.users.some((u) => u.usn === normalizedUsn)) return { error: 'USN already registered.' };
    db.users.push({
      id: userId,
      fullName: sanitizeText(fullName, 80),
      email: normalizedEmail,
      usn: normalizedUsn,
      role: 'student',
      passwordHash,
      status: 'active',
      emailVerified: skipVerify,
      tokenVersion: 1,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
      flaggedReason: null,
    });
    db.authTokens.push({
      id: crypto.randomUUID(),
      userId,
      type: 'verify_email',
      tokenHash: sha256(rawToken),
      expMs: Date.now() + 86400000,
      usedAt: null,
    });
    logAudit(db, {
      actorId: userId,
      actorEmail: normalizedEmail,
      action: 'STUDENT_REGISTERED',
      targetType: 'user',
      targetId: userId,
      details: `USN ${normalizedUsn} registered.`,
    });
    return { ok: true };
  });
  if (out.error) return res.status(409).json({ error: out.error });
  if (!config.isProd) {
    console.info(`[CyberShield DEV EMAIL] Verify ${normalizedEmail}: ${config.clientOrigin}/verify-email?token=${rawToken}`);
  }
  return res.status(201).json({
    message: 'Registration successful! Verify your college email before login. (In local dev mode, check the server terminal for the verification link.)',
  });
});

router.post('/verify-email', requireCsrfHeader, async (req, res) => {
  const token = String(req.body?.token || '');
  if (token.length < 20) return res.status(400).json({ error: 'Invalid verification token.' });
  const hashed = sha256(token);
  const out = await updateDB((db) => {
    const rec = db.authTokens.find(
      (t) => t.type === 'verify_email' && t.tokenHash === hashed && !t.usedAt && t.expMs > Date.now()
    );
    if (!rec) return { error: 'Verification link invalid or expired.' };
    const user = db.users.find((u) => u.id === rec.userId);
    if (!user) return { error: 'Account not found.' };
    rec.usedAt = new Date().toISOString();
    user.emailVerified = true;
    return { ok: true, email: user.email };
  });
  if (out.error) return res.status(400).json({ error: out.error });
  return res.json({ message: `Email verified for ${out.email}. You can now log in.` });
});

router.post('/login', authLimiter, requireCsrfHeader, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter valid email and password.' });
  const email = parsed.data.email.toLowerCase();
  const key = `student:${email}:${req.ip}`;
  if (checkLockout(key)) return res.status(429).json({ error: 'Login temporarily locked for 10 minutes.' });
  const db = readDB();
  const user = db.users.find((u) => u.email === email && u.role === 'student');
  const ok = await bcrypt.compare(parsed.data.password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !ok) {
    recordFail(key);
    return res.status(401).json({ error: 'Invalid student credentials.' });
  }
  if (!user.emailVerified && !skipVerify) {
    return res.status(403).json({ error: 'Your college email is pending SOC admin verification. Once verified, you can log in normally.' });
  }
  if (user.status === 'suspended') {
    return res.status(403).json({ error: 'Account suspended pending administrator review.' });
  }
  failedLogins.delete(key);
  const updated = await updateDB((mut) => {
    const u = mut.users.find((x) => x.id === user.id);
    if (u) u.lastLoginAt = new Date().toISOString();
    return u;
  });
  issueCookie(res, updated);
  return res.json({ user: publicUser(updated) });
});

router.post('/admin/login', adminLoginLimiter, requireCsrfHeader, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter valid administrator credentials.' });
  const email = parsed.data.email.toLowerCase();
  const key = `admin:${email}:${req.ip}`;
  if (checkLockout(key)) return res.status(429).json({ error: 'Administrator login temporarily locked for 10 minutes.' });
  const db = readDB();
  const admin = db.users.find((u) => u.email === email && u.role === 'admin');
  const ok = await bcrypt.compare(parsed.data.password, admin ? admin.passwordHash : DUMMY_HASH);
  if (!admin || !ok) {
    recordFail(key);
    await updateDB((mut) =>
      logAudit(mut, {
        actorEmail: email,
        action: 'ADMIN_LOGIN_FAILED',
        targetType: 'auth',
        details: `Failed admin login from ${req.ip}`,
      })
    );
    return res.status(401).json({ error: 'Invalid administrator credentials.' });
  }
  failedLogins.delete(key);
  const updated = await updateDB((mut) => {
    const a = mut.users.find((x) => x.id === admin.id);
    if (a) a.lastLoginAt = new Date().toISOString();
    logAudit(mut, {
      actorId: admin.id,
      actorEmail: admin.email,
      action: 'ADMIN_LOGIN_SUCCESS',
      targetType: 'auth',
      details: `Admin signed in from ${req.ip}`,
    });
    return a;
  });
  issueCookie(res, updated);
  return res.json({ user: publicUser(updated) });
});

router.post('/logout', requireCsrfHeader, async (req, res) => {
  const token = req.cookies?.[config.cookieName];
  if (token) {
    try {
      const p = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
      await updateDB((db) => {
        db.revokedTokens.push({ jti: p.jti, expMs: p.exp * 1000 });
      });
    } catch {}
  }
  res.clearCookie(config.cookieName, { httpOnly: true, sameSite: 'lax', secure: config.isProd, path: '/' });
  return res.json({ message: 'Logged out safely.' });
});

router.post('/forgot-password', authLimiter, requireCsrfHeader, async (req, res) => {
  const parsed = z.object({ email: z.string().trim().email().max(120) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter a valid email address.' });
  const email = parsed.data.email.toLowerCase();
  const raw = randomToken(24);
  let found = false;
  await updateDB((db) => {
    const u = db.users.find((x) => x.email === email && x.role === 'student');
    if (!u) return;
    found = true;
    db.authTokens.push({
      id: crypto.randomUUID(),
      userId: u.id,
      type: 'reset_password',
      tokenHash: sha256(raw),
      expMs: Date.now() + 900000,
      usedAt: null,
    });
  });
  if (found && !config.isProd) {
    console.info(`[CyberShield DEV EMAIL] Password reset ${email}: ${config.clientOrigin}/reset-password?token=${raw}`);
  }
  return res.json({
    message: 'If an eligible student account matches, a reset link has been sent (check server terminal in dev mode).',
  });
});

router.post('/reset-password', authLimiter, requireCsrfHeader, async (req, res) => {
  const parsed = z
    .object({
      token: z.string().min(20),
      password: z.string().min(10).max(128),
      confirmPassword: z.string().min(10).max(128),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Provide a valid token and strong password.' });
  if (parsed.data.password !== parsed.data.confirmPassword) return res.status(400).json({ error: 'Passwords do not match.' });
  if (!isStrongPassword(parsed.data.password)) {
    return res.status(400).json({ error: 'Password must be 10+ chars with upper, lower, digit, and symbol.' });
  }
  const newHash = await bcrypt.hash(parsed.data.password, 12);
  const hashed = sha256(parsed.data.token);
  const out = await updateDB((db) => {
    const rec = db.authTokens.find(
      (t) => t.type === 'reset_password' && t.tokenHash === hashed && !t.usedAt && t.expMs > Date.now()
    );
    if (!rec) return { error: 'Reset link invalid or expired.' };
    const u = db.users.find((x) => x.id === rec.userId);
    if (!u) return { error: 'Account not found.' };
    rec.usedAt = new Date().toISOString();
    u.passwordHash = newHash;
    u.tokenVersion = (u.tokenVersion || 1) + 1;
    logAudit(db, {
      actorId: u.id,
      actorEmail: u.email,
      action: 'PASSWORD_RESET',
      targetType: 'user',
      targetId: u.id,
      details: 'Password updated; prior sessions revoked.',
    });
    return { ok: true };
  });
  if (out.error) return res.status(400).json({ error: out.error });
  return res.json({ message: 'Password updated. Please sign in.' });
});

export default router;