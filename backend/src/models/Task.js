import mongoose from 'mongoose';
import { applyIdTransform } from './schemaHelpers.js';

const taskSchema = new mongoose.Schema(
  {
    task_code: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    project_id: { type: String, required: true },
    assigned_to: { type: String, required: true },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
    status: {
      type: String,
      enum: ['To Do', 'In Progress', 'Completed', 'On Hold'],
      default: 'To Do',
    },
    start_date: { type: String, required: true },
    due_date: { type: String, required: true },
    estimated_hours: { type: Number, default: 0 },
    actual_hours: { type: Number, default: 0 },
  },
  { timestamps: true }
);

applyIdTransform(taskSchema);

export const Task = mongoose.model('Task', taskSchema);
