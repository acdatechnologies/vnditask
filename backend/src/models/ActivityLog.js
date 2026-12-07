import mongoose from 'mongoose';
import { applyIdTransform } from './schemaHelpers.js';

const activityLogSchema = new mongoose.Schema(
  {
    actor_id: { type: String, required: true },
    action: { type: String, required: true },
    entity_type: { type: String, required: true },
    details: { type: String, required: true },
    created_at: { type: String, default: () => new Date().toISOString() },
  },
  { timestamps: true }
);

applyIdTransform(activityLogSchema);

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
