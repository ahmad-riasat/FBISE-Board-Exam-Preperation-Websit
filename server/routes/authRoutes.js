import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    {
      id: user._id.toString(),
      rollNumber: user.rollNumber,
      fullName: user.fullName,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: '6h' }
  );
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const fullName = String(req.body.fullName || '').trim();
    const rollNumber = String(req.body.rollNumber || '').trim();
    const password = String(req.body.password || '');

    if (fullName.length < 3 || fullName.length > 40) {
      return res.status(422).json({ ok: false, error: 'Full name must be 3–40 characters.' });
    }
    if (!/^[0-9]{6}$/.test(rollNumber)) {
      return res.status(422).json({ ok: false, error: 'FBISE Roll Number must be exactly 6 digits.' });
    }
    if (password.length < 6) {
      return res.status(422).json({ ok: false, error: 'Password must be at least 6 characters.' });
    }

    const existing = await User.findOne({ rollNumber });
    if (existing) {
      return res.status(409).json({ ok: false, error: 'This 6-digit Roll Number is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ fullName, rollNumber, passwordHash, role: 'student' });

    return res.status(201).json({
      ok: true,
      token: signToken(user),
      user: { id: user._id, fullName: user.fullName, rollNumber: user.rollNumber, role: user.role },
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const rollNumber = String(req.body.rollNumber || '').trim();
    const password = String(req.body.password || '');

    if (!/^[0-9]{6}$/.test(rollNumber) || !password) {
      return res.status(422).json({ ok: false, error: 'Valid 6-digit Roll Number and password required.' });
    }

    const user = await User.findOne({ rollNumber });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ ok: false, error: 'Invalid Roll Number or password.' });
    }

    return res.json({
      ok: true,
      token: signToken(user),
      user: { id: user._id, fullName: user.fullName, rollNumber: user.rollNumber, role: user.role },
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// GET /api/auth/me (Includes bookmarked revision questions)
router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id)
    .select('-passwordHash')
    .populate('bookmarkedQuestions');
  if (!user) return res.status(404).json({ ok: false, error: 'User not found.' });
  return res.json({ ok: true, user });
});

// POST /api/auth/bookmarks/:questionId (Toggle Revision Bookmark - New Feature)
router.post('/bookmarks/:questionId', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const qId = req.params.questionId;
    const exists = user.bookmarkedQuestions.some((id) => id.toString() === qId);

    if (exists) {
      user.bookmarkedQuestions = user.bookmarkedQuestions.filter((id) => id.toString() !== qId);
    } else {
      user.bookmarkedQuestions.push(qId);
    }
    await user.save();
    await user.populate('bookmarkedQuestions');
    return res.json({ ok: true, bookmarkedQuestions: user.bookmarkedQuestions });
  } catch (err) {
    return res.status(400).json({ ok: false, error: 'Invalid question ID for bookmark.' });
  }
});

export default router;