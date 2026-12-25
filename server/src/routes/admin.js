import express from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { readDB, updateDB } from '../db/store.js';
import { requireAuth, requireRole, requireCsrfHeader } from '../middleware/auth.js';
import { publicUser, sanitizeText } from '../utils/security.js';

const router = express.Router();
router.use(requireAuth, requireRole('admin'));

function addAudit(db, admin, action, targetType, targetId, details) {
  db.auditLogs.unshift({
    id: crypto.randomUUID(),
    actorId: admin.id,
    actorEmail: admin.email,
    action,
    targetType,
    targetId: targetId || null,
    details: sanitizeText(details, 500),
    createdAt: new Date().toISOString(),
  });
  db.auditLogs = db.auditLogs.slice(0, 500);
}

router.get('/stats', (_req, res) => {
  const db = readDB();
  const students = db.users.filter((u) => u.role === 'student');
  const byCategory = {};
  const byStatus = { Submitted: 0, 'Under Review': 0, Investigating: 0, Resolved: 0 };
  for (const inc of db.incidents) {
    byCategory[inc.category] = (byCategory[inc.category] || 0) + 1;
    byStatus[inc.status] = (byStatus[inc.status] || 0) + 1;
  }
  const trendMap = new Map();
  for (let i = 13; i >= 0; i--) {
    trendMap.set(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10), 0);
  }
  for (const inc of db.incidents) {
    const k = String(inc.createdAt).slice(0, 10);
    if (trendMap.has(k)) trendMap.set(k, trendMap.get(k) + 1);
  }
  res.json({
    summary: {
      totalStudents: students.length,
      activeStudents: students.filter((s) => s.status === 'active').length,
      suspendedStudents: students.filter((s) => s.status === 'suspended').length,
      flaggedStudents: students.filter((s) => Boolean(s.flaggedReason)).length,
      totalReports: db.incidents.length,
      pendingReports: db.incidents.filter((i) => i.status !== 'Resolved').length,
      flaggedReports: db.incidents.filter((i) => i.flagged).length,
      resolvedReports: byStatus.Resolved,
    },
    byCategory: Object.entries(byCategory).map(([name, count]) => ({ name, count })),
    byStatus: Object.entries(byStatus).map(([name, count]) => ({ name, count })),
    trend: Array.from(trendMap.entries()).map(([d, reports]) => ({ date: d.slice(5), reports })),
  });
});

router.get('/incidents', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const status = String(req.query.status || '').trim();
  const flaggedOnly = req.query.flagged === 'true';
  const db = readDB();
  const uMap = new Map(db.users.map((u) => [u.id, u]));
  let list = db.incidents.map((inc) => {
    const rep = uMap.get(inc.reporterId);
    return {
      id: inc.id,
      incidentId: inc.incidentId,
      category: inc.category,
      incidentType: inc.incidentType,
      description: inc.description,
      suspiciousUrl: inc.suspiciousUrl,
      occurredAt: inc.occurredAt,
      status: inc.status,
      flagged: Boolean(inc.flagged),
      flagReason: inc.flagReason || null,
      hasAttachment: Boolean(inc.attachment),
      adminNotes: inc.adminNotes || [],
      createdAt: inc.createdAt,
      updatedAt: inc.updatedAt,
      reporter: rep ? { id: rep.id, fullName: rep.fullName, usn: rep.usn, email: rep.email } : { fullName: 'Removed', usn: 'N/A', email: 'N/A' },
    };
  });
  if (status && status !== 'All') list = list.filter((i) => i.status === status);
  if (flaggedOnly) list = list.filter((i) => i.flagged);
  if (q) {
    list = list.filter(
      (i) =>
        i.incidentId.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        (i.reporter.usn || '').toLowerCase().includes(q) ||
        (i.reporter.fullName || '').toLowerCase().includes(q)
    );
  }
  res.json({ incidents: list });
});

router.patch('/incidents/:id', requireCsrfHeader, async (req, res) => {
  const parsed = z
    .object({
      status: z.enum(['Submitted', 'Under Review', 'Investigating', 'Resolved']).optional(),
      note: z.string().trim().max(800).optional(),
      clearFlag: z.boolean().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid update payload.' });
  const out = await updateDB((db) => {
    const inc = db.incidents.find((i) => i.id === req.params.id);
    if (!inc) return { error: 'Incident not found.' };
    const ch = [];
    if (parsed.data.status && parsed.data.status !== inc.status) {
      ch.push(`status ${inc.status} -> ${parsed.data.status}`);
      inc.status = parsed.data.status;
    }
    if (parsed.data.note) {
      inc.adminNotes = inc.adminNotes || [];
      inc.adminNotes.push({ text: sanitizeText(parsed.data.note, 800), authorEmail: req.user.email, createdAt: new Date().toISOString() });
      ch.push('added note');
    }
    if (parsed.data.clearFlag && inc.flagged) {
      inc.flagged = false;
      inc.flagReason = null;
      ch.push('cleared flag');
    }
    inc.updatedAt = new Date().toISOString();
    if (ch.length) addAudit(db, req.user, 'INCIDENT_UPDATED', 'incident', inc.incidentId, ch.join('; '));
    return { ok: true, incident: inc };
  });
  if (out.error) return res.status(404).json({ error: out.error });
  return res.json({ message: 'Incident updated.', incident: out.incident });
});

router.get('/users', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const db = readDB();
  let students = db.users
    .filter((u) => u.role === 'student')
    .map((u) => {
      const reps = db.incidents.filter((i) => i.reporterId === u.id);
      return { ...publicUser(u), reportCount: reps.length, flaggedReports: reps.filter((i) => i.flagged).length };
    });
  if (q) {
    students = students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        (s.usn || '').toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
    );
  }
  res.json({ users: students });
});

router.patch('/users/:id/status', requireCsrfHeader, async (req, res) => {
  const parsed = z
    .object({
      status: z.enum(['active', 'suspended']),
      reason: z.string().trim().max(300).optional().default(''),
      clearFlag: z.boolean().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid status update.' });
  const out = await updateDB((db) => {
    const u = db.users.find((x) => x.id === req.params.id && x.role === 'student');
    if (!u) return { error: 'Student account not found.' };
    u.status = parsed.data.status;
    if (parsed.data.status === 'suspended') {
      u.tokenVersion = (u.tokenVersion || 1) + 1;
      u.flaggedReason = sanitizeText(parsed.data.reason || 'Suspended by admin.', 300);
    } else if (parsed.data.clearFlag) {
      u.flaggedReason = null;
    }
    addAudit(
      db,
      req.user,
      parsed.data.status === 'suspended' ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
      'user',
      u.usn || u.email,
      parsed.data.reason || `Set to ${parsed.data.status}`
    );
    return { ok: true, user: publicUser(u) };
  });
  if (out.error) return res.status(404).json({ error: out.error });
  return res.json({ message: 'Student status updated.', user: out.user });
});


router.patch('/users/:id/verify', requireCsrfHeader, async (req, res) => {
  const out = await updateDB((db) => {
    const u = db.users.find((x) => x.id === req.params.id && x.role === 'student');
    if (!u) return { error: 'Student account not found.' };
    if (!u.emailVerified) {
      u.emailVerified = true;
      addAudit(db, req.user, 'USER_EMAIL_VERIFIED', 'user', u.usn || u.email, `Verified email for ${u.email}`);
    }
    return { ok: true, user: publicUser(u) };
  });
  if (out.error) return res.status(404).json({ error: out.error });
  return res.json({ message: 'Student email verified.', user: out.user });
});
router.get('/audit-logs', (_req, res) => {
  res.json({ logs: readDB().auditLogs.slice(0, 150) });
});

export default router;