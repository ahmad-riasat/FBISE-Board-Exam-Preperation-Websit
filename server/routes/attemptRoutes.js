import express from 'express';
import Attempt from '../models/Attempt.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// GET /api/attempts?className=...&subjectName=...&search=...
router.get('/', requireAuth, async (req, res) => {
  const { className, subjectName, search } = req.query;
  const query = req.user.role === 'admin' ? {} : { userId: req.user.id };

  if (className) query.className = className;
  if (subjectName) query.subjectName = subjectName;
  if (search) {
    query.$or = [
      { subjectName: { $regex: String(search), $options: 'i' } },
      { studentNote: { $regex: String(search), $options: 'i' } },
      { candidateName: { $regex: String(search), $options: 'i' } },
    ];
  }

  const attempts = await Attempt.find(query).sort({ createdAt: -1 });

  // Compute Summary Statistics
  const totalAttempts = attempts.length;
  const avgAccuracy = totalAttempts
    ? Math.round(attempts.reduce((sum, a) => sum + a.accuracyPercent, 0) / totalAttempts)
    : 0;

  return res.json({
    ok: true,
    summary: { totalAttempts, avgAccuracy },
    attempts,
  });
});

// POST /api/attempts (Create Attempt)
router.post('/', requireAuth, async (req, res) => {
  try {
    const { candidateName, rollNumber, className, subjectName, score, totalQuestions, isAutoSubmitted, studentNote } = req.body;

    if (!isAutoSubmitted) {
      if (!candidateName || candidateName.trim().length < 3) {
        return res.status(422).json({ ok: false, error: 'Candidate name must be at least 3 characters.' });
      }
      if (!/^[0-9]{6}$/.test(String(rollNumber || ''))) {
        return res.status(422).json({ ok: false, error: 'Roll number must be 6 digits.' });
      }
    }

    if (typeof score !== 'number' || typeof totalQuestions !== 'number' || totalQuestions <= 0 || score < 0 || score > totalQuestions) {
      return res.status(422).json({ ok: false, error: 'Invalid score payload.' });
    }

    const accuracyPercent = Math.round((score / totalQuestions) * 100);
    const attempt = await Attempt.create({
      userId: req.user.id,
      candidateName: candidateName?.trim() || 'Not Provided',
      rollNumber: /^[0-9]{6}$/.test(String(rollNumber || '')) ? String(rollNumber) : 'Not Provided',
      className,
      subjectName,
      score,
      totalQuestions,
      accuracyPercent,
      isAutoSubmitted: Boolean(isAutoSubmitted),
      studentNote: String(studentNote || '').trim(),
    });

    return res.status(201).json({ ok: true, attempt });
  } catch (err) {
    return res.status(422).json({ ok: false, error: err.message });
  }
});

// PUT /api/attempts/:id (Update Reflection Note — Owner Only)
router.put('/:id', requireAuth, async (req, res) => {
  const note = String(req.body.studentNote ?? '').trim();
  if (note.length > 200) {
    return res.status(422).json({ ok: false, error: 'Reflection note cannot exceed 200 characters.' });
  }

  const attempt = await Attempt.findById(req.params.id);
  if (!attempt) return res.status(404).json({ ok: false, error: 'Attempt not found.' });
  if (attempt.userId.toString() !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ ok: false, error: 'Unauthorized: You do not own this record.' });
  }

  attempt.studentNote = note;
  await attempt.save();
  return res.json({ ok: true, attempt });
});

// DELETE /api/attempts/:id (Delete Attempt — Owner or Admin Only)
router.delete('/:id', requireAuth, async (req, res) => {
  const attempt = await Attempt.findById(req.params.id);
  if (!attempt) return res.status(404).json({ ok: false, error: 'Attempt not found.' });
  if (attempt.userId.toString() !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ ok: false, error: 'Unauthorized: You do not own this record.' });
  }

  await attempt.deleteOne();
  return res.json({ ok: true, message: 'Attempt deleted successfully.' });
});

export default router;