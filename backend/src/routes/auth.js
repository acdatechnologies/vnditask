import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Employee } from '../models/Employee.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const router = Router();

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const employee = await Employee.findOne({ email: email.trim().toLowerCase() }).select('+password_hash');
    if (!employee) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await employee.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(employee);
    await ActivityLog.create({
      actor_id: employee.id,
      action: 'User login',
      entity_type: 'Auth',
      details: `${employee.full_name} signed in`,
    });

    res.json({ token, user: employee.toJSON() });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toJSON() });
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required.' });
    }
    // Always return success to avoid leaking registered emails
    res.json({ message: 'If that email exists, a reset instruction has been sent.' });
  } catch (err) {
    next(err);
  }
});

router.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const employee = await Employee.findById(req.user.id).select('+password_hash');
    if (!employee) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const isMatch = await employee.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }

    employee.password_hash = await bcrypt.hash(newPassword, 10);
    await employee.save();

    await ActivityLog.create({
      actor_id: employee.id,
      action: 'Changed password',
      entity_type: 'Auth',
      details: `${employee.full_name} updated their password`,
    });

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
