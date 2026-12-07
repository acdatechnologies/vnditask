import mongoose from 'mongoose';
import { applyIdTransform } from './schemaHelpers.js';

const projectSchema = new mongoose.Schema(
  {
    project_code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    client_name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    manager_id: { type: String, required: true },
    member_ids: { type: [String], default: [] },
    start_date: { type: String, required: true },
    deadline: { type: String, required: true },
    budget: { type: Number, default: 0 },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
    status: {
      type: String,
      enum: ['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled'],
      default: 'Planning',
    },
    progress_percentage: { type: Number, min: 0, max: 100, default: 0 },
  },
  { timestamps: true }
);

applyIdTransform(projectSchema);

export const Project = mongoose.model('Project', projectSchema);
