import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config.js';
import { readDB, updateDB } from '../db/store.js';
import { requireAuth, requireRole, requireCsrfHeader } from '../middleware/auth.js';
import {
  verifyCaptchaAnswer,
  sanitizeText,
  normalizeForFingerprint,
  generateIncidentId,
  detectImageMime,
  sha256,
} from '../utils/security.js';

const router = express.Router();

const CATEGORIES = [
  'Phishing Email/SMS',
  'UPI / OTP Fraud',
  'Suspicious QR Code',
  'Fake Website / Impersonation',
  'Account Compromise',
  'Social Engineering',
  'Malicious Link / Attachment',
  'Other',
];
const TYPES = ['Student Targeted', 'Campus Impersonation', 'Suspicious Link', 'Observed Threat'];

const submitLimiter = rateLimit({
  windowMs: 600000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many report requests. Slow down.' },
});

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 3145728, files: 1 } });

const incidentSchema = z.object({
  category: z.enum(CATEGORIES),
  incidentType: z.enum(TYPES),
  description: z.string().trim().min(20, 'Provide at least 20 characters describing the incident.').max(2000),
  suspiciousUrl: z.string().trim().max(500).optional().default(''),
  occurredAt: z.string().trim().min(8).max(40),
  captchaToken: z.string().min(1),
  captchaAnswer: z.union([z.string(), z.number()]),
});

function forStudent(i) {
  return {
    id: i.id,
    incidentId: i.incidentId,
    category: i.category,
    incidentType: i.incidentType,
    description: i.description,
    suspiciousUrl: i.suspiciousUrl,
    occurredAt: i.occurredAt,
    status: i.status,
    hasAttachment: Boolean(i.attachment),
    adminNotes: (i.adminNotes || []).map((n) => ({ text: n.text, createdAt: n.createdAt })),
    createdAt: i.createdAt,
    updatedAt: i.updatedAt,
  };
}

router.post('/', requireAuth, requireRole('student'), requireCsrfHeader, submitLimiter, upload.single('screenshot'), async (req, res) => {
  const parsed = incidentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid incident details.' });
  }
  const { category, incidentType, description, suspiciousUrl, occurredAt, captchaToken, captchaAnswer } = parsed.data;
  if (!verifyCaptchaAnswer(captchaToken, captchaAnswer)) {
    return res.status(400).json({ error: 'CAPTCHA verification failed.' });
  }
  const cleanUrl = sanitizeText(suspiciousUrl, 500);
  if (cleanUrl) {
    try {
      const u = new URL(cleanUrl.startsWith('http') ? cleanUrl : `https://${cleanUrl}`);
      if (!['http:', 'https:'].includes(u.protocol)) {
        return res.status(400).json({ error: 'URL must use http:// or https://.' });
      }
    } catch {
      return res.status(400).json({ error: 'Invalid URL syntax.' });
    }
  }
  const parsedDate = new Date(occurredAt);
  if (Number.isNaN(parsedDate.getTime())) return res.status(400).json({ error: 'Invalid date and time.' });

  let attachmentMeta = null;
  if (req.file) {
    const det = detectImageMime(req.file.buffer);
    if (!det) {
      return res.status(400).json({ error: 'Screenshot must be a valid PNG, JPEG, or WEBP image (max 3 MB).' });
    }
    const filename = `${crypto.randomUUID()}${det.ext}`;
    fs.mkdirSync(config.uploadsDir, { recursive: true });
    fs.writeFileSync(path.join(config.uploadsDir, filename), req.file.buffer);
    attachmentMeta = { filename, mime: det.mime, size: req.file.size };
  }

  const cleanDesc = sanitizeText(description, 2000);
  const fp = sha256(`${req.user.id}|${category}|${normalizeForFingerprint(cleanDesc)}|${cleanUrl.toLowerCase()}`);

  const out = await updateDB((db) => {
    const now = Date.now();
    const hourList = db.incidents.filter((i) => i.reporterId === req.user.id && now - new Date(i.createdAt).getTime() < 3600000);
    const dayList = db.incidents.filter((i) => i.reporterId === req.user.id && now - new Date(i.createdAt).getTime() < 86400000);
    if (hourList.length >= config.maxReportsPerHour) {
      const u = db.users.find((x) => x.id === req.user.id);
      if (u) u.flaggedReason = 'Exceeded hourly report threshold.';
      return { status: 429, error: `Hourly limit reached (${config.maxReportsPerHour}/hour).` };
    }
    if (dayList.length >= config.maxReportsPerDay) {
      const u = db.users.find((x) => x.id === req.user.id);
      if (u) u.flaggedReason = 'Exceeded daily report threshold.';
      return { status: 429, error: `Daily limit reached (${config.maxReportsPerDay}/day).` };
    }
    if (dayList.some((i) => i.fingerprint === fp)) {
      const u = db.users.find((x) => x.id === req.user.id);
      if (u && !u.flaggedReason) u.flaggedReason = 'Duplicate submission attempt within 24h.';
      return { status: 409, error: 'Duplicate of a report you already submitted in the past 24 hours.' };
    }
    const burst = hourList.length >= Math.max(2, config.maxReportsPerHour - 2);
    const inc = {
      id: crypto.randomUUID(),
      incidentId: generateIncidentId(),
      reporterId: req.user.id,
      category,
      incidentType,
      description: cleanDesc,
      suspiciousUrl: cleanUrl,
      occurredAt: parsedDate.toISOString(),
      status: 'Submitted',
      flagged: burst,
      flagReason: burst ? 'High submission frequency in past hour.' : null,
      fingerprint: fp,
      attachment: attachmentMeta,
      adminNotes: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.incidents.unshift(inc);
    if (burst) {
      const u = db.users.find((x) => x.id === req.user.id);
      if (u) u.flaggedReason = 'Rapid submissions flagged for admin review.';
    }
    return { ok: true, incident: inc };
  });

  if (out.error) {
    if (attachmentMeta) fs.rmSync(path.join(config.uploadsDir, attachmentMeta.filename), { force: true });
    return res.status(out.status).json({ error: out.error });
  }
  return res.status(201).json({ message: 'Incident submitted securely.', incident: forStudent(out.incident) });
});

router.get('/my', requireAuth, requireRole('student'), (req, res) => {
  const db = readDB();
  res.json({ incidents: db.incidents.filter((i) => i.reporterId === req.user.id).map(forStudent) });
});

router.get('/track/:incidentId', requireAuth, (req, res) => {
  const target = String(req.params.incidentId || '').trim().toUpperCase();
  const db = readDB();
  const inc = db.incidents.find((i) => i.incidentId === target);
  if (!inc || (req.user.role !== 'admin' && inc.reporterId !== req.user.id)) {
    return res.status(404).json({ error: 'Incident ID not found in your account.' });
  }
  return res.json({ incident: forStudent(inc) });
});

router.get('/:id/attachment', requireAuth, (req, res) => {
  const db = readDB();
  const inc = db.incidents.find((i) => i.id === req.params.id);
  if (!inc || !inc.attachment) return res.status(404).json({ error: 'Attachment not found.' });
  if (req.user.role !== 'admin' && inc.reporterId !== req.user.id) return res.status(403).json({ error: 'Access denied.' });
  const safePath = path.join(config.uploadsDir, path.basename(inc.attachment.filename));
  if (!fs.existsSync(safePath)) return res.status(404).json({ error: 'File unavailable.' });
  res.setHeader('Content-Type', inc.attachment.mime);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, max-age=300');
  return res.sendFile(safePath);
});

export default router;