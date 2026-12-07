import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { Employee } from './models/Employee.js';
import { Project } from './models/Project.js';
import { Task } from './models/Task.js';
import { TimeLog } from './models/TimeLog.js';
import { Notification } from './models/Notification.js';
import { ActivityLog } from './models/ActivityLog.js';

export async function seedDatabase({ force = false } = {}) {
  const existingCount = await Employee.countDocuments();
  if (existingCount > 0 && !force) {
    console.log('Database already contains data. Skipping seed (pass --force to reset).');
    return;
  }

  if (force) {
    await Promise.all([
      Employee.deleteMany({}),
      Project.deleteMany({}),
      Task.deleteMany({}),
      TimeLog.deleteMany({}),
      Notification.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);
  }

  const passwordHash = await bcrypt.hash('vnd2026', 10);

  await Employee.create({
    employee_code: 'VND-001',
    full_name: 'Admin',
    email: 'admin@vnd.io',
    password_hash: passwordHash,
    phone: '',
    department: 'Administration',
    designation: 'Administrator',
    role: 'Super Admin',
    joining_date: new Date().toISOString().slice(0, 10),
    status: 'Active',
  });

  console.log('Seeded MongoDB with default Super Admin account (admin@vnd.io).');
}

// Run directly when executed via `node src/seed.js`
const isDirectRun = process.argv[1]?.endsWith('seed.js');
if (isDirectRun) {
  const force = process.argv.includes('--force');
  connectDB()
    .then(() => seedDatabase({ force }))
    .then(() => mongoose.disconnect())
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
