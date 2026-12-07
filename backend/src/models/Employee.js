import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { applyIdTransform } from './schemaHelpers.js';

const employeeSchema = new mongoose.Schema(
  {
    employee_code: { type: String, required: true, unique: true, trim: true },
    full_name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, required: true, select: false },
    phone: { type: String, default: '' },
    avatar_url: { type: String, default: '' },
    department: {
      type: String,
      enum: ['Development', 'Design', 'Digital Marketing', 'Testing / QA', 'Management', 'Administration'],
      default: 'Development',
    },
    designation: { type: String, required: true, trim: true },
    role: {
      type: String,
      enum: ['Super Admin', 'Admin', 'Project Manager', 'Team Leader', 'Developer', 'QA Tester'],
      default: 'Developer',
    },
    joining_date: { type: String, required: true },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  { timestamps: true }
);

employeeSchema.methods.comparePassword = function comparePassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.password_hash);
};

applyIdTransform(employeeSchema, ['password_hash']);

export const Employee = mongoose.model('Employee', employeeSchema);
