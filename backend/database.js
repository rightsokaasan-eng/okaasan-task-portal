const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const fs = require('node:fs');

// Ensure data directory exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'tasks.db');
const db = new DatabaseSync(dbPath);

// Initialize schema
function initDatabase() {
  // 1. Users table (Admin & Employee roles)
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'employee')),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 2. Tasks table
  // Columns requested: Project no., Priority, Portal, due date, status, Notes
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_no TEXT NOT NULL,
      priority TEXT NOT NULL CHECK(priority IN ('Low', 'Medium', 'High', 'Urgent')),
      portal TEXT NOT NULL,
      due_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'In Progress', 'Completed')),
      notes TEXT,
      created_by_role TEXT NOT NULL DEFAULT 'employee',
      created_by_name TEXT NOT NULL DEFAULT 'Employee',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 3. Notifications Seen table
  // Tracks per-user dismissed/seen notifications so popup doesn't repeat on page load
  db.exec(`
    CREATE TABLE IF NOT EXISTS notifications_seen (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      notification_key TEXT NOT NULL,
      seen_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, notification_key),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  db.prepare(`DELETE FROM users WHERE (username = 'admin' AND password = 'admin123') OR (username IN ('employee', 'employee2') AND password = 'emp123')`).run();

  // Seed initial tasks if table is empty
  const taskCountStmt = db.prepare('SELECT COUNT(*) as count FROM tasks');
  const taskCount = taskCountStmt.get().count;

  if (taskCount === 0) {
    const insertTask = db.prepare(`
      INSERT INTO tasks (project_no, priority, portal, due_date, status, notes, created_by_role, created_by_name)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Helper to get formatted YYYY-MM-DD string with day offset
    const getDateOffset = (days) => {
      const d = new Date();
      d.setDate(d.getDate() + days);
      return d.toISOString().split('T')[0];
    };

    // Task due in 2 days (triggers 2-day reminder popup!)
    insertTask.run(
      'PRJ-101',
      'High',
      'Client Portal',
      getDateOffset(2),
      'In Progress',
      'Complete initial frontend prototype and check responsive layout.',
      'admin',
      'Administrator'
    );

    // Task due in 1 day (triggers 1-day reminder popup!)
    insertTask.run(
      'PRJ-102',
      'Urgent',
      'Upwork',
      getDateOffset(1),
      'Pending',
      'Prepare contract deliverables and API documentation for client review.',
      'employee',
      'Rahul Sharma'
    );

    // Task due today
    insertTask.run(
      'PRJ-103',
      'Medium',
      'Freelancer',
      getDateOffset(0),
      'Pending',
      'Finalize unit test coverage for payment gateway integration.',
      'employee',
      'Priya Patel'
    );

    // Task due in 5 days
    insertTask.run(
      'PRJ-104',
      'Low',
      'Internal Portal',
      getDateOffset(5),
      'Pending',
      'Update team dependency audit and security patch report.',
      'admin',
      'Administrator'
    );

    // Completed task
    insertTask.run(
      'PRJ-100',
      'Medium',
      'Client Portal',
      getDateOffset(-3),
      'Completed',
      'Setup baseline database schemas and project wireframes.',
      'admin',
      'Administrator'
    );

    console.log('Seeded initial sample tasks with realistic due dates');
  }
}

initDatabase();

module.exports = db;
