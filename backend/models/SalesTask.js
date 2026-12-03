const mongoose = require('mongoose');

const salesTaskSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, default: '', trim: true },
    contact_no: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['', 'In Progress', 'Irrelevant'],
      default: ''
    },
    assigned_to: { type: String, default: '' },
    assigned_name: { type: String, default: '' },
    created_by_role: { type: String, default: 'employee' },
    created_by_name: { type: String, default: 'Employee' }
  },
  { timestamps: true }
);

module.exports = mongoose.models.SalesTask || mongoose.model('SalesTask', salesTaskSchema);
