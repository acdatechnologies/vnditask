import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Employee } from '../models/Employee.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (_req, res, next) => {
  try {
    const items = await Employee.find().sort({ employee_code: 1 });
    res.json(items.map((doc) => doc.toJSON()));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { id: _ignored, password, ...payload } = req.body;
    const password_hash = await bcrypt.hash(password || 'vnd2026', 10);
    const created = await Employee.create({ ...payload, password_hash });
    res.status(201).json(created.toJSON());
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const { id: _ignored, password, ...updates } = req.body;
    if (password) {
      updates.password_hash = await bcrypt.hash(password, 10);
    }
    const updated = await Employee.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      return res.status(404).json({ error: 'Employee not found.' });
    }
    res.json(updated.toJSON());
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await Employee.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Employee not found.' });
    }
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
