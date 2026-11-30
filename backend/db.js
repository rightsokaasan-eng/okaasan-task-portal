require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Task = require('./models/Task');
const NotificationSeen = require('./models/NotificationSeen');

const MONGODB_URI = process.env.MONGODB_URI;

async function connectDB() {
  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is not defined in .env file');
  }

  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB Atlas successfully!');
    await seedInitialData();
  } catch (err) {
    console.error('❌ MongoDB Atlas connection error:', err);
    process.exit(1);
  }
}

async function seedInitialData() {
  // Drop only the old demo accounts while they still use the published plaintext passwords.
  const legacyAccounts = [
    { username: 'admin', password: 'admin123' },
    { username: 'employee', password: 'emp123' },
    { username: 'employee2', password: 'emp123' }
  ];
  for (const account of legacyAccounts) {
    const removed = await User.deleteOne(account);
    if (removed.deletedCount) {
      console.log(`Removed static demo account: ${account.username}`);
    }
  }

  // Seed sample tasks only when the database has none.
  const taskCount = await Task.countDocuments();
  if (taskCount === 0) {
    const getDateOffset = (days) => {
      const d = new Date();
      d.setDate(d.getDate() + days);
      return d.toISOString().split('T')[0];
    };

    await Task.create([
      {
        project_no: 'PRJ-101',
        priority: 'High',
        portal: 'Client Portal',
        due_date: getDateOffset(2),
        status: 'In Progress',
        notes: 'Complete initial frontend prototype and check responsive layout.',
        created_by_role: 'admin',
        created_by_name: 'Administrator'
      },
      {
        project_no: 'PRJ-102',
        priority: 'Urgent',
        portal: 'Upwork',
        due_date: getDateOffset(1),
        status: 'Pending',
        notes: 'Prepare contract deliverables and API documentation for client review.',
        created_by_role: 'employee',
        created_by_name: 'Rahul Sharma'
      },
      {
        project_no: 'PRJ-103',
        priority: 'Medium',
        portal: 'Freelancer',
        due_date: getDateOffset(0),
        status: 'Pending',
        notes: 'Finalize unit test coverage for payment gateway integration.',
        created_by_role: 'employee',
        created_by_name: 'Priya Patel'
      },
      {
        project_no: 'PRJ-104',
        priority: 'Low',
        portal: 'Internal Portal',
        due_date: getDateOffset(5),
        status: 'Pending',
        notes: 'Update team dependency audit and security patch report.',
        created_by_role: 'admin',
        created_by_name: 'Administrator'
      },
      {
        project_no: 'PRJ-100',
        priority: 'Medium',
        portal: 'Client Portal',
        due_date: getDateOffset(-3),
        status: 'Completed',
        notes: 'Setup baseline database schemas and project wireframes.',
        created_by_role: 'admin',
        created_by_name: 'Administrator'
      }
    ]);
    console.log('🌱 Seeded initial tasks with realistic due dates into MongoDB Atlas');
  }
}

module.exports = {
  connectDB,
  User,
  Task,
  NotificationSeen
};
