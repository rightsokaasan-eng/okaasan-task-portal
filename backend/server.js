require('dotenv').config();
// Prefer IPv4 for outbound connections - Atlas whitelist may only list the IPv4 address
require('node:dns').setDefaultResultOrder('ipv4first');
const express = require('express');
const cors = require('cors');
const path = require('node:path');
const fs = require('node:fs');
const multer = require('multer');
const XLSX = require('xlsx');
const { connectDB, User, Task, NotificationSeen, SalesTask } = require('./db');
const { hashPassword, verifyPassword, isHashed } = require('./password');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Request logger
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} [${req.method}] ${req.url}`);
  next();
});

// Helper to format Mongo task document for frontend (ensures `id` string exists)
const formatTask = (doc) => {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    ...obj,
    id: obj._id ? obj._id.toString() : obj.id
  };
};

// Helper to format User document for frontend
const formatUser = (u) => {
  if (!u) return null;
  const obj = u.toObject ? u.toObject() : u;
  return {
    id: obj._id ? obj._id.toString() : obj.id,
    username: obj.username,
    name: obj.name,
    role: obj.role,
    department: obj.department || (obj.role === 'admin' ? 'all' : 'tender')
  };
};

// ==========================================
// AUTHENTICATION & USERS (MongoDB Atlas)
// ==========================================

// Register endpoint
const normalizeSecret = (value) => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');

app.post('/api/auth/register', async (req, res) => {
  const { username, password, name, recoveryAnswer, department } = req.body;
  // Only one admin exists - public signup always creates an employee account
  const role = 'employee';

  if (!username || !password || !name) {
    return res.status(400).json({ error: 'Username, password, and name are required' });
  }

  const validRoles = ['admin', 'employee'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: 'Role must be either admin or employee' });
  }

  const cleanUsername = username.trim().toLowerCase();

  if (cleanUsername.length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  if (recoveryAnswer && normalizeSecret(recoveryAnswer).length < 3) {
    return res.status(400).json({ error: 'Recovery word must be at least 3 characters' });
  }

  try {
    const existing = await User.findOne({ username: cleanUsername });
    if (existing) {
      return res.status(409).json({ error: 'Username already exists. Please choose another or login.' });
    }

    const cleanDepartment = ['sales', 'tender'].includes(department) ? department : 'tender';

    const newUser = await User.create({
      username: cleanUsername,
      password: hashPassword(password),
      name: name.trim(),
      role,
      department: role === 'admin' ? 'all' : cleanDepartment,
      recoveryAnswer: recoveryAnswer ? hashPassword(normalizeSecret(recoveryAnswer)) : ''
    });

    res.status(201).json({
      success: true,
      message: `Registered successfully as ${role.toUpperCase()} in MongoDB Atlas!`,
      user: formatUser(newUser)
    });
  } catch (err) {
    console.error('Error during registration:', err);
    res.status(500).json({ error: 'Failed to register user' });
  }
});

// Login endpoint (with role check: Admin and Employee separate gates)
app.post('/api/auth/login', async (req, res) => {
  const { username, password, expectedRole } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const cleanUsername = username.trim().toLowerCase();

  try {
    const user = await User.findOne({ username: cleanUsername });
    if (!user || !verifyPassword(password, user.password)) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    if (!isHashed(user.password)) {
      user.password = hashPassword(password);
      await user.save();
    }

    // Role check for separate login portals
    if (expectedRole && user.role !== expectedRole) {
      if (expectedRole === 'admin') {
        return res.status(403).json({
          error: `Access Denied: Account "${user.name}" is an EMPLOYEE. Please use the Employee Sign In portal.`
        });
      } else if (expectedRole === 'employee') {
        return res.status(403).json({
          error: `Access Denied: Account "${user.name}" is an ADMIN. Please use the Admin Sign In portal.`
        });
      }
    }

    res.json({ success: true, user: formatUser(user) });
  } catch (err) {
    console.error('Error during login:', err);
    res.status(500).json({ error: 'Failed to login' });
  }
});

// Reset a forgotten password with the recovery word chosen at sign up.
// Older accounts that have no recovery word can use the full name from sign up.
app.post('/api/auth/forgot-password', async (req, res) => {
  const { username, recoveryAnswer, newPassword } = req.body;

  if (!username || !recoveryAnswer || !newPassword) {
    return res.status(400).json({ error: 'Username, full name, and new password are required' });
  }
  if (String(newPassword).length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters' });
  }

  const cleanUsername = username.trim().toLowerCase();
  const secret = normalizeSecret(recoveryAnswer);

  try {
    const user = await User.findOne({ username: cleanUsername });
    const matchesRecovery = user && (
      (user.recoveryAnswer && verifyPassword(secret, user.recoveryAnswer)) ||
      secret === normalizeSecret(user.name)
    );

    if (!user || !matchesRecovery) {
      return res.status(401).json({
        error: 'Username or full name does not match. Enter the name used at sign up.'
      });
    }

    user.password = hashPassword(newPassword);
    if (!user.recoveryAnswer) {
      user.recoveryAnswer = hashPassword(secret);
    }
    await user.save();

    res.json({
      success: true,
      message: 'Password updated. You are signed in.',
      user: formatUser(user)
    });
  } catch (err) {
    console.error('Error resetting password:', err);
    res.status(500).json({ error: 'Failed to reset password' });
  }
});

// Change username and/or password. Current password is required.
app.put('/api/auth/credentials', async (req, res) => {
  const { userId, currentPassword, username, newPassword } = req.body;

  if (!userId || !currentPassword) {
    return res.status(400).json({ error: 'Current password is required' });
  }

  const nextUsername = typeof username === 'string' ? username.trim().toLowerCase() : '';
  const nextPassword = typeof newPassword === 'string' ? newPassword : '';

  if (!nextUsername && !nextPassword) {
    return res.status(400).json({ error: 'Enter a new username, a new password, or both' });
  }

  if (nextUsername && nextUsername.length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters' });
  }
  if (nextPassword && nextPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters' });
  }

  try {
    const user = await User.findById(userId);
    if (!user || !verifyPassword(currentPassword, user.password)) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    if (nextUsername && nextUsername !== user.username) {
      const taken = await User.findOne({ username: nextUsername });
      if (taken) {
        return res.status(409).json({ error: 'That username is already taken' });
      }
      user.username = nextUsername;
    }

    user.password = hashPassword(nextPassword || currentPassword);
    await user.save();

    res.json({
      success: true,
      message: 'Login details updated',
      user: formatUser(user)
    });
  } catch (err) {
    console.error('Error updating credentials:', err);
    res.status(500).json({ error: 'Failed to update login details' });
  }
});

// Get all users
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find({}).sort({ role: 1, name: 1 });
    res.json(users.map(formatUser));
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// ==========================================
// TASKS CRUD (MongoDB Atlas)
// ==========================================

// GET /api/tasks with filters (status, priority, portal, search)
app.get('/api/tasks', async (req, res) => {
  const { status, priority, portal, search } = req.query;

  try {
    // Auto-mark overdue active tasks as "Missed"
    const todayStr = new Date().toISOString().split('T')[0];
    await Task.updateMany(
      { status: { $in: ['Pending', 'In Progress'] }, due_date: { $lt: todayStr } },
      { $set: { status: 'Missed' } }
    );

    const filter = {};

    if (status && status !== 'All') {
      filter.status = status;
    }

    if (priority && priority !== 'All') {
      filter.priority = priority;
    }

    if (portal && portal !== 'All') {
      filter.portal = portal;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { project_no: regex },
        { notes: regex },
        { portal: regex },
        { search_text: regex }
      ];
    }

    const tasks = await Task.find(filter).sort({ due_date: 1, createdAt: -1 });
    res.json(tasks.map(formatTask));
  } catch (err) {
    console.error('Error fetching tasks:', err);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// POST /api/tasks - Both Admin and Employee can add tasks
app.post('/api/tasks', async (req, res) => {
  const {
    project_no,
    priority,
    portal,
    due_date,
    status = 'Pending',
    notes = '',
    created_by_role = 'employee',
    created_by_name = 'Employee'
  } = req.body;

  if (!project_no || !priority || !portal || !due_date) {
    return res.status(400).json({
      error: 'Please provide Project no., Priority, Portal, and Due Date'
    });
  }

  const validPriorities = ['Low', 'Medium', 'High', 'Urgent'];
  if (!validPriorities.includes(priority)) {
    return res.status(400).json({ error: `Priority must be one of: ${validPriorities.join(', ')}` });
  }

  const validStatuses = ['Pending', 'In Progress', 'Irrelevant', 'Completed', 'Missed'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${validStatuses.join(', ')}` });
  }

  try {
    const newTask = await Task.create({
      project_no: project_no.trim(),
      priority,
      portal: portal.trim(),
      due_date,
      status,
      notes: notes ? notes.trim() : '',
      created_by_role,
      created_by_name
    });

    res.status(201).json(formatTask(newTask));
  } catch (err) {
    console.error('Error creating task:', err);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// ==========================================
// EXCEL IMPORT (Admin uploads .xlsx/.xls/.csv -> tasks)
// ==========================================
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /\.(xlsx|xls|csv)$/i.test(file.originalname || '') ||
      ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
       'application/vnd.ms-excel',
       'text/csv'].includes(file.mimetype);
    cb(ok ? null : new Error('Only .xlsx, .xls or .csv files are allowed'), ok);
  }
});

const normalizeHeader = (h) => String(h || '').toLowerCase().replace(/[^a-z0-9]/g, '');

const findColumn = (headers, matcher) => headers.findIndex((h) => matcher(normalizeHeader(h)));

const toIsoDate = (value) => {
  if (value == null || value === '') return null;
  if (value instanceof Date && !isNaN(value)) return value.toISOString().slice(0, 10);
  if (typeof value === 'number') {
    // Excel serial date
    const d = XLSX.SSF.parse_date_code(value);
    if (d) {
      const dt = new Date(Date.UTC(d.y, d.m - 1, d.d));
      return dt.toISOString().slice(0, 10);
    }
  }
  const s = String(value).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
  if (m) {
    let year = parseInt(m[3], 10);
    if (year < 100) year += 2000;
    const day = parseInt(m[1], 10);
    const month = parseInt(m[2], 10);
    // Assume DD/MM/YYYY (common in this region); if month > 12 it must be DD/MM
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (!isNaN(dt)) return dt.toISOString().slice(0, 10);
  }
  const dt = new Date(s);
  if (!isNaN(dt)) return dt.toISOString().slice(0, 10);
  return null;
};

const normalizePriority = (value) => {
  const s = String(value || '').toLowerCase();
  if (s.includes('urgent')) return 'Urgent';
  if (s.includes('high')) return 'High';
  if (s.includes('med') || s.includes('normal')) return 'Medium';
  if (s.includes('low')) return 'Low';
  return 'Medium';
};

const normalizeStatus = (value) => {
  const s = String(value || '').toLowerCase();
  if (!s.trim()) return 'Pending';
  if (s.includes('irrelevant') || s.includes('irrel') || s.includes('n/a') || s.includes('not applicable')) return 'Irrelevant';
  if (s.includes('miss') || s.includes('overdue') || s.includes('failed') || s.includes('lose') || s.includes('lost')) return 'Missed';
  if (s.includes('complete') || s.includes('done') || s.includes('closed') || s.includes('won') || s.includes('qualified')) return 'Completed';
  if (s.includes('progress') || s.includes('wip') || s.includes('ongoing') || s.includes('start') || s.includes('active')) return 'In Progress';
  if (s.includes('pend') || s.includes('todo') || s.includes('to do') || s.includes('new') || s.includes('open')) return 'Pending';
  return 'Pending';
};

// Load an uploaded spreadsheet: detects real format by magic bytes,
// falls back to plain-text CSV/TSV parsing when binary parse fails.
const loadWorkbook = (buffer, filename, mimetype) => {
  const name = filename || '';
  const looksCsv = /\.csv$/i.test(name) || mimetype === 'text/csv' || mimetype === 'application/csv';
  const isZip = buffer.length > 2 && buffer[0] === 0x50 && buffer[1] === 0x4b; // .xlsx = ZIP
  const isOle2 = buffer.length > 4 && buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0; // .xls

  if (looksCsv || (!isZip && !isOle2)) {
    return XLSX.read(buffer.toString('utf8'), { type: 'string' });
  }
  return XLSX.read(buffer, { type: 'buffer', cellDates: false });
};

app.post('/api/tasks/import', upload.single('file'), async (req, res) => {
  const userRole = req.headers['x-user-role'] || req.query.role || (req.body && req.body.role);
  if (userRole !== 'admin') {
    return res.status(403).json({
      error: 'Access Denied: Only Admin can import tasks from Excel.'
    });
  }

  if (!req.file) {
    return res.status(400).json({ error: 'Please upload an Excel file (.xlsx, .xls or .csv)' });
  }

  let workbook;
  try {
    workbook = loadWorkbook(req.file.buffer, req.file.originalname, req.file.mimetype);
  } catch (parseErr) {
    // Last resort: try reading the whole file as plain text (CSV/TSV)
    try {
      workbook = XLSX.read(req.file.buffer.toString('utf8'), { type: 'string' });
    } catch {
      console.error('Excel parse failed:', parseErr);
      return res.status(400).json({
        error: 'Could not read this file. Please upload a valid .xlsx, .xls or .csv file. If the Excel is password-protected, remove the password first.'
      });
    }
  }

  try {
    // Import only the FIRST sheet of the workbook
    const sheetNames = workbook.SheetNames.slice(0, 1);
    if (!sheetNames.length) {
      return res.status(400).json({ error: 'The Excel file has no sheets' });
    }

    // New file import = fresh tracker: remove previously imported tasks marked Irrelevant
    const removedIrrelevant = await Task.deleteMany({
      status: 'Irrelevant'
    });

    // Load ALL existing tasks to prevent duplicates (manual + imported)
    const existing = await Task.find({}, 'project_no due_date portal extra_data excel_headers excel_row');
    const existingKeys = new Set(
      existing.map((t) => `${String(t.project_no).toLowerCase()}|${t.due_date}|${String(t.portal).toLowerCase()}`)
    );
    // Strict duplicate guard: same TDR No. already imported -> skip entirely
    const tdrOf = (t) => {
      if (t.extra_data?.TDR) return String(t.extra_data.TDR).trim().toLowerCase();
      const idx = (t.excel_headers || []).findIndex((h) => /^tdr$/i.test(h));
      return idx !== -1 ? String(t.excel_row?.[idx] ?? '').trim().toLowerCase() : '';
    };
    const existingTdrs = new Set(existing.map(tdrOf).filter(Boolean));
    // Same project/tender number = duplicate, regardless of date or portal
    const existingProjectNos = new Set(
      existing.map((t) => String(t.project_no || '').trim().toLowerCase()).filter((p) => p && !/^row-\d+$/.test(p))
    );

    const today = new Date().toISOString().slice(0, 10);
    let imported = 0;
    let skipped = 0;
    const errors = [];

    // Import EVERY sheet in the workbook (e.g. tender list + bank-wise sheets)
    for (const [sheetIdx, sheetName] of sheetNames.entries()) {
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
      header: 1,
      defval: '',
      raw: true
    });

    // Same data but formatted exactly as displayed in Excel (dates, currency, etc.)
    const displayRows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
      header: 1,
      defval: '',
      raw: false
    });

    if (!rows.length) {
      skipped++;
      continue;
    }

    // Find the header row: scan first 10 rows for a "project" column
    let headerIdx = -1;
    for (let i = 0; i < Math.min(10, rows.length); i++) {
      if ((rows[i] || []).some((c) => /project/i.test(String(c)))) {
        headerIdx = i;
        break;
      }
    }
    if (headerIdx === -1) headerIdx = 0;

    const headers = (rows[headerIdx] || []).map((h) => String(h).trim());
    const norm = headers.map(normalizeHeader);

    // Flexible column matching: tries several aliases so different Excel formats work
    const findFirst = (matchers) => {
      for (const matcher of matchers) {
        const idx = norm.findIndex(matcher);
        if (idx !== -1) return idx;
      }
      return -1;
    };

    // Project number: "Project No", "Tender No", "TDR", "Tender ID", etc.
    const colProject = findFirst([
      (h) => h.includes('project'),
      (h) => h === 'tenderno' || (h.includes('tender') && h.includes('no')),
      (h) => h === 'tdr',
      (h) => h === 'tenderid' || h === 'tenderidno',
      (h) => h.includes('tender')
    ]);
    const colPriority = findFirst([(h) => h.includes('prior')]);
    // Portal: "Portal", "Tendering Authority", "Information Source", etc.
    const colPortal = findFirst([
      (h) => h.includes('portal'),
      (h) => h.includes('authority'),
      (h) => h.includes('source')
    ]);
    const colDue = findFirst([(h) => h.includes('due') || h.includes('date')]);
    const colStatus = findFirst([(h) => h.includes('status') || h === 'stage']);

    // Progress-tracker style columns (e.g. TO DO / IN PROGRESS / DONE / % COMPLETE)
    const colTodo = findFirst([(h) => h === 'todo' || h.includes('to do')]);
    const colInProgress = findFirst([(h) => h === 'inprogress' || h.includes('in progress')]);
    const colDone = findFirst([(h) => h === 'done' || h === 'completed' || h.includes('complete') && !h.includes('percent')]);
    const colPct = findFirst([(h) => h.includes('percent') || h.includes('pct') || h === 'complete']);

    // Notes: Remarks, Tender Brief, Description, etc. (all matching columns joined)
    const noteCols = norm
      .map((h, i) => ({ h, i }))
      .filter(({ h }) => h.includes('note') || h.includes('remark') || h.includes('desc') || h.includes('brief'))
      .map(({ i }) => i);

    if (colProject === -1) {
      errors.push(`Sheet "${sheetName}": no project/tender number column found - skipped`);
      continue;
    }

    // Columns already mapped to task fields - everything else goes into extra_data
    const mappedCols = new Set(
      [colProject, colPriority, colPortal, colDue, colStatus, colTodo, colInProgress, colDone, colPct, ...noteCols].filter((i) => i !== -1)
    );

    let consecutiveEmpty = 0;
    for (let i = headerIdx + 1; i < rows.length; i++) {
      const row = rows[i] || [];

      // Fully empty row -> possible section break. Stop after 2 in a row
      // so data below the main table (other sections) is not imported.
      const isRowEmpty = row.every((c) => c === '' || c == null);
      if (isRowEmpty) {
        consecutiveEmpty++;
        if (consecutiveEmpty >= 2) break;
        continue;
      }
      consecutiveEmpty = 0;

      let projectNo = String(row[colProject] ?? '').trim();
      // Empty tender/project no is OK - show the row anyway with a fallback id
      if (!projectNo) projectNo = `ROW-${i + 1}`;
      if (/^total|^sum|^grand/i.test(projectNo)) {
        skipped++;
        continue;
      }

      // Skip if this TDR No. was already imported before
      const tdrIdx = norm.findIndex((h) => h === 'tdr');
      const rowTdr = tdrIdx !== -1 ? String(row[tdrIdx] ?? '').trim().toLowerCase() : '';
      if (rowTdr && existingTdrs.has(rowTdr)) {
        skipped++;
        continue;
      }
      if (rowTdr) existingTdrs.add(rowTdr);

      const projKey = projectNo.toLowerCase();
      if (existingProjectNos.has(projKey)) {
        skipped++;
        continue;
      }
      existingProjectNos.add(projKey);

      const portal = colPortal !== -1 ? String(row[colPortal] ?? '').trim() : '';
      const dueDate = (colDue !== -1 ? toIsoDate(row[colDue]) : null) || today;
      const key = `${projectNo.toLowerCase()}|${dueDate}|${portal.toLowerCase()}`;

      if (existingKeys.has(key)) {
        skipped++;
        continue;
      }

      // Status: explicit column, or derive from TO DO / IN PROGRESS / DONE / % COMPLETE trackers
      let status = 'Pending';
      if (colStatus !== -1) {
        status = normalizeStatus(row[colStatus]);
      } else {
        const num = (i) => {
          if (i === -1) return 0;
          const n = parseFloat(String(row[i] ?? '').replace(/[^0-9.\-]/g, ''));
          return isNaN(n) ? 0 : n;
        };
        // "-", "—", "N/A", "0", "0%" etc. mean EMPTY in tracker columns
        const hasValue = (i) => {
          if (i === -1) return false;
          const s = String(row[i] ?? '').trim();
          if (!s) return false;
          if (/^[-–—]$/.test(s) || /^n\/?a$/i.test(s) || /^(nil|none|no|-)$/i.test(s)) return false;
          const n = parseFloat(s.replace(/[^0-9.\-]/g, ''));
          if (!isNaN(n) && n === 0) return false;
          return true;
        };
        const pct = num(colPct);
        const done = num(colDone);
        const inProg = num(colInProgress);
        if (pct > 0) {
          status = pct >= 100 ? 'Completed' : 'In Progress';
        } else if (done > 0 || hasValue(colDone)) {
          status = 'Completed';
        } else if (inProg > 0 || hasValue(colInProgress)) {
          status = 'In Progress';
        }
      }

      // Overdue rule: past due date + not completed/irrelevant/missed -> Missed
      if (dueDate < today && (status === 'Pending' || status === 'In Progress')) {
        status = 'Missed';
      }

      // Notes: join all note-like columns (Remarks, Tender Brief, etc.)
      const notes = noteCols
        .map((i) => String(row[i] ?? '').trim())
        .filter(Boolean)
        .join(' | ');

      // Store every other non-empty column so no Excel data is lost
      const extra = {};
      headers.forEach((h, i) => {
        if (!h || mappedCols.has(i)) return;
        const v = row[i];
        if (v !== '' && v != null) {
          extra[h] = v instanceof Date ? v.toISOString().slice(0, 10) : v;
        }
      });

      // Display-formatted values for this row (exactly as shown in Excel)
      const displayRow = displayRows[i] || [];

      try {
        await Task.create({
          project_no: projectNo,
          priority: colPriority !== -1 ? normalizePriority(row[colPriority]) : 'Medium',
          portal: portal || 'Imported',
          due_date: dueDate,
          status,
          notes,
          created_by_role: 'admin',
          created_by_name: 'Excel Import',
          extra_data: extra,
          excel_headers: headers,
          // Store the values exactly as they appear in Excel (formatted text)
          excel_row: headers.map((h, colIdx) => {
            const dv = displayRow[colIdx];
            const v = dv !== undefined && dv !== '' ? dv : row[colIdx];
            return v instanceof Date ? v.toISOString().slice(0, 10) : v;
          }),
          source_sheet: sheetName,
          source_sheet_index: sheetIdx,
          search_text: [
            projectNo,
            portal,
            notes,
            ...Object.values(extra).map((v) => String(v ?? '')),
            ...headers.map((h, ci) => String(row[ci] ?? ''))
          ].join(' ')
        });
        existingKeys.add(key);
        imported++;
      } catch (err) {
        skipped++;
        if (errors.length < 5) errors.push(`"${sheetName}" row ${i + 1}: ${err.message}`);
      }
    }
    } // end sheet loop

    res.json({
      success: true,
      message: `Imported ${imported} task(s) from ${sheetNames.length} sheet(s)${skipped ? `, ${skipped} skipped (duplicates/empty)` : ''}${removedIrrelevant.deletedCount ? `, ${removedIrrelevant.deletedCount} irrelevant removed` : ''}`,
      imported,
      skipped,
      errors
    });
  } catch (err) {
    console.error('Error importing Excel:', err);
    res.status(500).json({ error: 'Failed to import Excel file: ' + (err.message || 'Unknown error') });
  }
});

// ==========================================
// SALES TASKS (Name / Email / Contact No / Status)
// ==========================================

const formatSalesTask = (doc) => {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : doc;
  return { ...obj, id: obj._id ? obj._id.toString() : obj.id };
};

const validSalesStatus = ['', 'In Progress', 'Irrelevant'];

app.get('/api/sales-tasks', async (req, res) => {
  try {
    const { userId, role } = req.query;
    let query = {};
    // Employees only see tasks assigned to them
    if (role && role !== 'admin' && userId) {
      query.assigned_to = userId;
    }
    const tasks = await SalesTask.find(query).sort({ createdAt: 1 });
    res.json(tasks.map(formatSalesTask));
  } catch (err) {
    console.error('Error fetching sales tasks:', err);
    res.status(500).json({ error: 'Failed to fetch sales tasks' });
  }
});

app.post('/api/sales-tasks', async (req, res) => {
  const userRole = req.headers['x-user-role'] || req.body.created_by_role;
  if (userRole !== 'admin') {
    return res.status(403).json({ error: 'Only Admin can add sales contacts' });
  }
  const { name, email, contact_no, status, assigned_to, assigned_name, created_by_name, created_by_role } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }
  try {
    const task = await SalesTask.create({
      name: name.trim(),
      email: (email || '').trim(),
      contact_no: (contact_no || '').trim(),
      status: validSalesStatus.includes(status) ? status : '',
      assigned_to: assigned_to || '',
      assigned_name: assigned_name || '',
      created_by_name: created_by_name || 'Employee',
      created_by_role: created_by_role || 'employee'
    });
    res.status(201).json(formatSalesTask(task));
  } catch (err) {
    console.error('Error creating sales task:', err);
    res.status(500).json({ error: 'Failed to create sales task' });
  }
});

app.put('/api/sales-tasks/:id', async (req, res) => {
  const { id } = req.params;
  const userRole = req.headers['x-user-role'];
  const { name, email, contact_no, status, assigned_to, assigned_name } = req.body;
  try {
    const updateData = {};
    const isAdmin = userRole === 'admin';
    if (isAdmin && name !== undefined) updateData.name = name.trim();
    if (isAdmin && email !== undefined) updateData.email = email.trim();
    if (isAdmin && contact_no !== undefined) updateData.contact_no = contact_no.trim();
    if (isAdmin && assigned_to !== undefined) updateData.assigned_to = assigned_to;
    if (isAdmin && assigned_name !== undefined) updateData.assigned_name = assigned_name;
    if (status !== undefined) {
      if (!validSalesStatus.includes(status)) {
        return res.status(400).json({ error: `Status must be one of: ${validSalesStatus.join(', ')}` });
      }
      updateData.status = status;
    }
    const updated = await SalesTask.findByIdAndUpdate(id, updateData, { new: true });
    if (!updated) return res.status(404).json({ error: 'Sales task not found' });
    res.json(formatSalesTask(updated));
  } catch (err) {
    console.error('Error updating sales task:', err);
    res.status(500).json({ error: 'Failed to update sales task' });
  }
});

app.delete('/api/sales-tasks/:id', async (req, res) => {
  const userRole = req.headers['x-user-role'] || req.query.role;
  if (userRole !== 'admin') {
    return res.status(403).json({ error: 'Only Admin can delete sales tasks' });
  }
  try {
    const deleted = await SalesTask.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Sales task not found' });
    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting sales task:', err);
    res.status(500).json({ error: 'Failed to delete sales task' });
  }
});

// PUT /api/tasks/:id - Update task details / status
app.put('/api/tasks/:id', async (req, res) => {
  const { id } = req.params;
  const { project_no, priority, portal, due_date, status, notes, qualification, ra_status, result } = req.body;

  try {
    const updateData = {};
    if (project_no !== undefined) updateData.project_no = project_no.trim();
    if (priority !== undefined) updateData.priority = priority;
    if (portal !== undefined) updateData.portal = portal.trim();
    if (due_date !== undefined) updateData.due_date = due_date;
    if (status !== undefined) updateData.status = status;
    if (notes !== undefined) updateData.notes = notes.trim();
    if (qualification !== undefined) updateData.qualification = qualification;
    if (ra_status !== undefined) updateData.ra_status = ra_status;
    if (result !== undefined) updateData.result = result;

    const updatedTask = await Task.findByIdAndUpdate(id, updateData, { new: true });
    if (!updatedTask) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json(formatTask(updatedTask));
  } catch (err) {
    console.error('Error updating task:', err);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// DELETE /api/tasks/:id - ADMIN ONLY!
// Employee cannot delete tasks: "empolye sirf task add kra but dlte na krain aur admin task dlte and add dono kr skta hai"
app.delete('/api/tasks/:id', async (req, res) => {
  const { id } = req.params;
  const userRole = req.headers['x-user-role'] || req.query.role || req.body.role;

  console.log(`Delete request for task ID ${id} with role: ${userRole}`);

  if (userRole !== 'admin') {
    return res.status(403).json({
      error: 'Access Denied: Only Admin can delete tasks. Employees are only permitted to view and add tasks.'
    });
  }

  try {
    const deleted = await Task.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Clean up notifications for this task
    await NotificationSeen.deleteMany({ notification_key: { $regex: `_${id}_` } });

    res.json({ success: true, message: `Task #${id} deleted successfully by Admin.` });
  } catch (err) {
    console.error('Error deleting task:', err);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

// ==========================================
// NOTIFICATIONS & REMINDER POPUP LOGIC
// ==========================================
app.get('/api/notifications', async (req, res) => {
  const userId = req.query.userId;
  if (!userId) {
    return res.status(400).json({ error: 'userId parameter is required' });
  }

  try {
    // Only check active tasks
    const tasks = await Task.find({ status: { $nin: ['Completed', 'Missed', 'Irrelevant'] } });

    // Fetch seen notifications for this user
    const seenRows = await NotificationSeen.find({ user_id: userId.toString() });
    const seenSet = new Set(seenRows.map((r) => r.notification_key));

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const notifications = [];

    for (const task of tasks) {
      if (!task.due_date) continue;

      const [year, month, day] = task.due_date.split('-').map(Number);
      const dueDate = new Date(year, month - 1, day);
      dueDate.setHours(0, 0, 0, 0);

      const diffTime = dueDate.getTime() - today.getTime();
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
      const taskIdStr = task._id.toString();

      // 1. Two days before due date reminder
      if (diffDays === 2) {
        const notifKey = `due_2days_${taskIdStr}_${task.due_date}`;
        notifications.push({
          key: notifKey,
          taskId: taskIdStr,
          project_no: task.project_no,
          portal: task.portal,
          priority: task.priority,
          due_date: task.due_date,
          diffDays: 2,
          type: '2_DAYS_LEFT',
          badge: '2 Days Left',
          severity: 'warning',
          title: `Upcoming Deadline in 2 Days`,
          message: `Project #${task.project_no} (${task.portal}) is due on ${task.due_date}. Priority: ${task.priority}.`,
          isSeen: seenSet.has(notifKey)
        });
      }

      // 2. One day before due date reminder
      else if (diffDays === 1) {
        const notifKey = `due_1day_${taskIdStr}_${task.due_date}`;
        notifications.push({
          key: notifKey,
          taskId: taskIdStr,
          project_no: task.project_no,
          portal: task.portal,
          priority: task.priority,
          due_date: task.due_date,
          diffDays: 1,
          type: '1_DAY_LEFT',
          badge: 'Due Tomorrow',
          severity: 'urgent',
          title: `Urgent Reminder: Due Tomorrow!`,
          message: `Project #${task.project_no} (${task.portal}) is due tomorrow (${task.due_date}). Please review status!`,
          isSeen: seenSet.has(notifKey)
        });
      }

      // 3. Due today
      else if (diffDays === 0) {
        const notifKey = `due_today_${taskIdStr}_${task.due_date}`;
        notifications.push({
          key: notifKey,
          taskId: taskIdStr,
          project_no: task.project_no,
          portal: task.portal,
          priority: task.priority,
          due_date: task.due_date,
          diffDays: 0,
          type: 'DUE_TODAY',
          badge: 'Due Today',
          severity: 'critical',
          title: `Deadline Alert: Due Today!`,
          message: `Project #${task.project_no} (${task.portal}) is scheduled for delivery today!`,
          isSeen: seenSet.has(notifKey)
        });
      }

      // 4. Overdue
      else if (diffDays < 0) {
        const notifKey = `due_overdue_${taskIdStr}_${task.due_date}`;
        notifications.push({
          key: notifKey,
          taskId: taskIdStr,
          project_no: task.project_no,
          portal: task.portal,
          priority: task.priority,
          due_date: task.due_date,
          diffDays,
          type: 'OVERDUE',
          badge: `${Math.abs(diffDays)}d Overdue`,
          severity: 'overdue',
          title: `Overdue Alert`,
          message: `Project #${task.project_no} (${task.portal}) missed its due date (${task.due_date}).`,
          isSeen: seenSet.has(notifKey)
        });
      }
    }

    notifications.sort((a, b) => {
      if (a.isSeen !== b.isSeen) return a.isSeen ? 1 : -1;
      return a.diffDays - b.diffDays;
    });

    const unseenNotifications = notifications.filter((n) => !n.isSeen);

    res.json({
      notifications,
      unseenCount: unseenNotifications.length,
      unseenList: unseenNotifications,
      totalCount: notifications.length
    });
  } catch (err) {
    console.error('Error fetching notifications:', err);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// POST /api/notifications/mark-seen - Marks notification(s) as seen in MongoDB
app.post('/api/notifications/mark-seen', async (req, res) => {
  const { userId, notificationKeys } = req.body;

  if (!userId || !notificationKeys || !Array.isArray(notificationKeys)) {
    return res.status(400).json({ error: 'userId and notificationKeys array are required' });
  }

  try {
    for (const key of notificationKeys) {
      await NotificationSeen.updateOne(
        { user_id: userId.toString(), notification_key: key },
        { $set: { seen_at: new Date() } },
        { upsert: true }
      );
    }

    res.json({ success: true, markedCount: notificationKeys.length });
  } catch (err) {
    console.error('Error marking notifications seen:', err);
    res.status(500).json({ error: 'Failed to mark notifications seen' });
  }
});

// POST /api/notifications/reset-seen - Reset seen status
app.post('/api/notifications/reset-seen', async (req, res) => {
  const { userId } = req.body;
  try {
    if (userId) {
      await NotificationSeen.deleteMany({ user_id: userId.toString() });
    } else {
      await NotificationSeen.deleteMany({});
    }
    res.json({ success: true, message: 'Notification seen history reset for testing' });
  } catch (err) {
    console.error('Error resetting notifications:', err);
    res.status(500).json({ error: 'Failed to reset notifications' });
  }
});

// Lightweight health check for uptime pings
app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

// ==========================================
// DASHBOARD STATS (MongoDB Atlas)
// ==========================================
app.get('/api/stats', async (req, res) => {
  try {
    const total = await Task.countDocuments();
    const pending = await Task.countDocuments({ status: 'Pending' });
    const inProgress = await Task.countDocuments({ status: 'In Progress' });
    const completed = await Task.countDocuments({ status: 'Completed' });

    const todayStr = new Date().toISOString().split('T')[0];
    const twoDaysLater = new Date();
    twoDaysLater.setDate(twoDaysLater.getDate() + 2);
    const twoDaysStr = twoDaysLater.toISOString().split('T')[0];

    const dueSoon = await Task.countDocuments({
      status: { $nin: ['Completed', 'Missed', 'Irrelevant'] },
      due_date: { $gte: todayStr, $lte: twoDaysStr }
    });

    const overdue = await Task.countDocuments({
      status: { $in: ['Pending', 'In Progress', 'Missed'] },
      due_date: { $lt: todayStr }
    });

    const missed = await Task.countDocuments({ status: 'Missed' });

    res.json({
      total,
      pending,
      inProgress,
      completed,
      dueSoon,
      overdue,
      missed
    });
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Serve frontend build if exists
const staticPath = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(staticPath)) {
  app.use(express.static(staticPath));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ error: 'Endpoint not found' });
    }
    res.sendFile(path.join(staticPath, 'index.html'));
  });
  console.log(`Serving static frontend build from: ${staticPath}`);
}

// Start Server after connecting to MongoDB Atlas
async function startServer() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`🚀 OKAASAN To-Do List Server running on http://localhost:${PORT}`);
    console.log(`🌐 Live Database: MongoDB Atlas (okaasan_todo)`);
  });
}

startServer();
