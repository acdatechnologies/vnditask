import mongoose from 'mongoose';
import { applyIdTransform } from './schemaHelpers.js';

const notificationSchema = new mongoose.Schema(
  {
    recipient_id: { type: String, required: true },
    type: {
      type: String,
      enum: [
        'New Task Assigned',
        'Task Deadline Reminder',
        'Task Status Updated',
        'New Project Assigned',
        'Project Deadline Reminder',
        'Task Approved',
        'Task Rejected',
        'New Comment',
        'Employee Updates',
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    is_read: { type: Boolean, default: false },
    created_at: { type: String, default: () => new Date().toISOString() },
  },
  { timestamps: true }
);

applyIdTransform(notificationSchema);

export const Notification = mongoose.model('Notification', notificationSchema);
