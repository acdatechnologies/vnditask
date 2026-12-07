import mongoose from 'mongoose';
import { applyIdTransform } from './schemaHelpers.js';

const timeLogSchema = new mongoose.Schema(
  {
    employee_id: { type: String, required: true },
    project_id: { type: String, required: true },
    task_id: { type: String, required: true },
    start_time: { type: String, required: true },
    end_time: { type: String, default: null },
    paused_duration_seconds: { type: Number, default: 0 },
    last_paused_at: { type: String, default: null },
    status: { type: String, enum: ['running', 'paused', 'completed'], default: 'running' },
    total_duration_seconds: { type: Number, default: 0 },
    log_date: { type: String, required: true },
    is_manual: { type: Boolean, default: false },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

applyIdTransform(timeLogSchema);

export const TimeLog = mongoose.model('TimeLog', timeLogSchema);
