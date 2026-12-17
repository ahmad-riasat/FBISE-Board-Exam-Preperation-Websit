import express from 'express';
import Question, { ALLOWED_SUBJECTS_BY_CLASS } from '../models/Question.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// GET /api/questions/subjects?class=Class 11
router.get('/subjects', async (req, res) => {
  const className = String(req.query.class || '');
  if (!ALLOWED_SUBJECTS_BY_CLASS[className]) {
    return res.status(400).json({ ok: false, error: 'Invalid FBISE class selected.' });
  }
  const availableInDb = await Question.distinct('subjectName', { className });
  return res.json({
    ok: true,
    allowedCurriculum: ALLOWED_SUBJECTS_BY_CLASS[className],
    subjects: availableInDb.sort(),
  });
});

// GET /api/questions?class=Class 12&subject=Pakistan Studies&search=...
router.get('/', async (req, res) => {
  const { class: className, subject: subjectName, search } = req.query;
  const filter = {};
  if (className) filter.className = className;
  if (subjectName) filter.subjectName = subjectName;
  if (search) filter.questionText = { $regex: String(search), $options: 'i' };

  const questions = await Question.find(filter).sort({ createdAt: 1 });
  const duration = questions.length > 0 ? questions[0].durationSeconds : className === 'Class 11' || className === 'Class 12' ? 1500 : 1200;

  return res.json({ ok: true, duration, questions });
});

// POST /api/questions (Admin Only - Create MCQ)
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const q = await Question.create({ ...req.body, createdBy: req.user.id });
    return res.status(201).json({ ok: true, question: q });
  } catch (err) {
    return res.status(422).json({ ok: false, error: err.message });
  }
});

// PUT /api/questions/:id (Admin Only - Edit MCQ)
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const q = await Question.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!q) return res.status(404).json({ ok: false, error: 'Question not found.' });
    return res.json({ ok: true, question: q });
  } catch (err) {
    return res.status(422).json({ ok: false, error: err.message });
  }
});

// DELETE /api/questions/:id (Admin Only - Delete MCQ)
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const q = await Question.findByIdAndDelete(req.params.id);
  if (!q) return res.status(404).json({ ok: false, error: 'Question not found.' });
  return res.json({ ok: true, message: 'Question deleted from bank.' });
});

export default router;