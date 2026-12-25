import express from 'express';
import { z } from 'zod';
import { readDB, updateDB } from '../db/store.js';
import { requireAuth, requireRole, requireCsrfHeader } from '../middleware/auth.js';

const router = express.Router();

router.get('/progress', requireAuth, requireRole('student'), (req, res) => {
  res.json({ progress: readDB().quizProgress.filter((p) => p.userId === req.user.id) });
});

router.post('/progress', requireAuth, requireRole('student'), requireCsrfHeader, async (req, res) => {
  const parsed = z
    .object({
      moduleId: z.string().trim().min(2).max(50),
      score: z.number().int().min(0).max(100),
      totalQuestions: z.number().int().min(1).max(20),
      completed: z.boolean(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid progress payload.' });
  }

  const { moduleId, score, totalQuestions, completed } = parsed.data;
  const entry = await updateDB((db) => {
    const ex = db.quizProgress.find((p) => p.userId === req.user.id && p.moduleId === moduleId);
    const rec = {
      userId: req.user.id,
      moduleId,
      score,
      totalQuestions,
      completed,
      updatedAt: new Date().toISOString(),
    };
    if (ex) {
      Object.assign(ex, { ...rec, score: Math.max(ex.score, score), completed: ex.completed || completed });
      return ex;
    }
    db.quizProgress.push(rec);
    return rec;
  });

  res.json({ entry });
});

export default router;