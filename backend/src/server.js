import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import { seedDatabase } from './seed.js';
import authRoutes from './routes/auth.js';
import employeeRoutes from './routes/employees.js';
import { createCrudRouter } from './routes/createCrudRouter.js';
import { Project } from './models/Project.js';
import { Task } from './models/Task.js';
import { TimeLog } from './models/TimeLog.js';
import { Notification } from './models/Notification.js';
import { ActivityLog } from './models/ActivityLog.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', database: 'mongodb' });
});

app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/projects', createCrudRouter(Project));
app.use(
  '/api/tasks',
  createCrudRouter(Task, {
    createRoles: ['Super Admin', 'Admin'],
    deleteRoles: ['Super Admin', 'Admin'],
  })
);
app.use('/api/time-logs', createCrudRouter(TimeLog));
app.use('/api/notifications', createCrudRouter(Notification));
app.use('/api/activity-logs', createCrudRouter(ActivityLog));

// Global error handler
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.name === 'ValidationError' || err.code === 11000 ? 400 : 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

async function start() {
  await connectDB();
  await seedDatabase();
  app.listen(PORT, () => {
    console.log(`VND Backend API running at http://localhost:${PORT}/api`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
