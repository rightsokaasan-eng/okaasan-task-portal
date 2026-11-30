const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    project_no: { type: String, required: true, trim: true },
    priority: { type: String, required: true, enum: ['Low', 'Medium', 'High', 'Urgent'] },
    portal: { type: String, required: true, trim: true },
    due_date: { type: String, required: true }, // Format: YYYY-MM-DD
    status: { type: String, required: true, enum: ['Pending', 'In Progress', 'Irrelevant', 'Completed', 'Missed'], default: 'Pending' },
    notes: { type: String, default: '' },
    created_by_role: { type: String, default: 'employee' },
    created_by_name: { type: String, default: 'Employee' },
    extra_data: { type: mongoose.Schema.Types.Mixed, default: {} }, // Raw Excel columns for imported tasks
    excel_headers: { type: [String], default: [] }, // Original Excel column headers (exact order)
    excel_row: { type: [mongoose.Schema.Types.Mixed], default: [] }, // Original Excel row values (exact order)
    source_sheet: { type: String, default: '' }, // Excel sheet name this row came from
    source_sheet_index: { type: Number, default: -1 }, // 0 = first sheet
    search_text: { type: String, default: '' }, // All cell values combined - for search
    qualification: { type: String, default: '' }, // Qualified / Disqualified
    ra_status: { type: String, default: '' }, // RA / Non-RA
    result: { type: String, default: '' } // Winning / Lose
  },
  { timestamps: true }
);

module.exports = mongoose.models.Task || mongoose.model('Task', taskSchema);
