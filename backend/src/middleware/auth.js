import jwt from 'jsonwebtoken';
import { Employee } from '../models/Employee.js';

const JWT_SECRET = process.env.JWT_SECRET || 'vnd-dev-secret-key-2026';

export function signToken(employee) {
  return jwt.sign(
    { sub: employee.id, role: employee.role, email: employee.email },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication token required.' });
    }

    const payload = jwt.verify(token, JWT_SECRET);
    const user = await Employee.findById(payload.sub);
    if (!user || user.status !== 'Active') {
      return res.status(401).json({ error: 'User not found or inactive.' });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}
