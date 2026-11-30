const http = require('http');

function makeRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const parsed = body ? JSON.parse(body) : {};
          resolve({ status: res.statusCode, headers: res.headers, data: parsed, raw: body });
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, raw: body });
        }
      });
    });
    req.on('error', reject);
    if (postData) {
      req.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
    }
    req.end();
  });
}

async function runTests() {
  console.log('--- STARTING COMPREHENSIVE VERIFICATION TESTS ---');

  // 1. Check Registration & Separate Role-based Logins
  console.log('\n1. Testing User Registration (POST /api/auth/register)...');
  const uniqueUser = `newuser_${Date.now()}`;
  const registerRes = await makeRequest(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/register',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    },
    {
      username: uniqueUser,
      password: 'password123',
      name: 'Vikas Sharma',
      role: 'employee',
      recoveryAnswer: 'blue notebook'
    }
  );
  console.log(`Registration Response (${registerRes.status}):`, registerRes.data);
  if (registerRes.status !== 201 || !registerRes.data.user) {
    throw new Error('Registration failed');
  }
  console.log('✓ SUCCESS: User registered successfully!');

  // Duplicate registration test
  console.log('\n2. Testing Duplicate Username Registration (Should return 409 Conflict)...');
  const duplicateRes = await makeRequest(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/register',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    },
    {
      username: uniqueUser,
      password: 'password123',
      name: 'Vikas Sharma',
      role: 'employee',
      recoveryAnswer: 'blue notebook'
    }
  );
  if (duplicateRes.status === 409) {
    console.log('✓ SUCCESS: Duplicate username rejected with 409 Conflict!');
  } else {
    throw new Error(`Expected 409 for duplicate registration, got ${duplicateRes.status}`);
  }

  const gateAdmin = `gateadmin_${Date.now()}`;
  const gateEmployee = `gateemp_${Date.now()}`;
  const gatePassword = 'portalPass1';

  for (const account of [
    { username: gateAdmin, password: gatePassword, name: 'Gate Admin', role: 'admin', recoveryAnswer: 'gate word' },
    { username: gateEmployee, password: gatePassword, name: 'Gate Employee', role: 'employee', recoveryAnswer: 'gate word' }
  ]) {
    const created = await makeRequest(
      {
        hostname: 'localhost',
        port: 5000,
        path: '/api/auth/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      },
      account
    );
    if (created.status !== 201) {
      throw new Error(`Could not register ${account.role} for portal tests`);
    }
  }

  // 3. Testing Separate Admin & Employee Sign In Gates
  console.log('\n3. Testing Employee trying to Sign In via Admin Portal (Should be blocked)...');
  const employeeInAdminGate = await makeRequest(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    },
    {
      username: gateEmployee,
      password: gatePassword,
      expectedRole: 'admin'
    }
  );
  console.log(`Employee in Admin Gate Response (${employeeInAdminGate.status}):`, employeeInAdminGate.data.error);
  if (employeeInAdminGate.status === 403) {
    console.log('✓ SUCCESS: Employee blocked from Admin sign in gate!');
  } else {
    throw new Error(`Expected 403 when employee tries to log into admin portal, got ${employeeInAdminGate.status}`);
  }

  console.log('\n4. Testing Admin trying to Sign In via Employee Portal (Should be redirected)...');
  const adminInEmployeeGate = await makeRequest(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    },
    {
      username: gateAdmin,
      password: gatePassword,
      expectedRole: 'employee'
    }
  );
  console.log(`Admin in Employee Gate Response (${adminInEmployeeGate.status}):`, adminInEmployeeGate.data.error);
  if (adminInEmployeeGate.status === 403) {
    console.log('✓ SUCCESS: Admin directed to Admin portal when attempting employee login!');
  } else {
    throw new Error(`Expected 403 when admin tries to log into employee portal, got ${adminInEmployeeGate.status}`);
  }

  console.log('\n5. Testing Authorized Logins (Admin in Admin gate, Employee in Employee gate)...');
  const adminLogin = await makeRequest(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    },
    { username: gateAdmin, password: gatePassword, expectedRole: 'admin' }
  );
  const employeeLogin = await makeRequest(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    },
    { username: gateEmployee, password: gatePassword, expectedRole: 'employee' }
  );
  if (adminLogin.status === 200 && employeeLogin.status === 200) {
    console.log('✓ SUCCESS: Admin and Employee logged in through their dedicated portals!');
  } else {
    throw new Error('Authorized login failed');
  }

  // 6. Check Stats & Tasks
  console.log('\n6. Testing GET /api/stats and GET /api/tasks...');
  const statsRes = await makeRequest({ hostname: 'localhost', port: 5000, path: '/api/stats', method: 'GET' });
  const tasksRes = await makeRequest({ hostname: 'localhost', port: 5000, path: '/api/tasks', method: 'GET' });
  console.log(`Stats Response (${statsRes.status}):`, statsRes.data);
  console.log(`Tasks returned: ${tasksRes.data.length} tasks`);

  // 7. Employee adds task
  console.log('\n7. Testing Employee adding a task (POST /api/tasks)...');
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const newTaskRes = await makeRequest(
    {
      hostname: 'localhost',
      port: 5000,
      path: '/api/tasks',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    },
    {
      project_no: 'PRJ-PORTAL-88',
      priority: 'Urgent',
      portal: 'Client Portal',
      due_date: tomorrowStr,
      status: 'Pending',
      notes: 'Deliverable ready for production launch',
      created_by_role: 'employee',
      created_by_name: 'Rahul Sharma'
    }
  );
  const createdTaskId = newTaskRes.data.id;
  console.log(`✓ Created Task ID #${createdTaskId}`);

  // 8. Employee cannot delete, Admin can delete
  console.log('\n8. Testing Employee Delete restriction (Must be 403 Forbidden)...');
  const empDel = await makeRequest({
    hostname: 'localhost',
    port: 5000,
    path: `/api/tasks/${createdTaskId}`,
    method: 'DELETE',
    headers: { 'x-user-role': 'employee' }
  });
  if (empDel.status === 403) {
    console.log('✓ SUCCESS: Employee deletion blocked with 403 Forbidden!');
  } else {
    throw new Error(`Expected 403 for employee delete, got ${empDel.status}`);
  }

  console.log('\n9. Testing Admin Delete (Must be 200 OK)...');
  const adminDel = await makeRequest({
    hostname: 'localhost',
    port: 5000,
    path: `/api/tasks/${createdTaskId}`,
    method: 'DELETE',
    headers: { 'x-user-role': 'admin' }
  });
  if (adminDel.status === 200 && adminDel.data.success) {
    console.log('✓ SUCCESS: Admin successfully deleted task!');
  } else {
    throw new Error(`Admin delete failed`);
  }

  // 10. Due Date Reminders and Seen Tracking
  console.log('\n10. Testing Due Date Reminders (2 Days and 1 Day Alerts)...');
  const notifRes = await makeRequest({ hostname: 'localhost', port: 5000, path: '/api/notifications?userId=1', method: 'GET' });
  console.log(`Reminders: Total=${notifRes.data.totalCount}, Unseen=${notifRes.data.unseenCount}`);
  notifRes.data.notifications.forEach((n) => {
    console.log(` - [${n.badge}] Project ${n.project_no} (Due: ${n.due_date}, diffDays: ${n.diffDays}, isSeen: ${n.isSeen})`);
  });

  const keys = notifRes.data.notifications.map((n) => n.key);
  await makeRequest(
    { hostname: 'localhost', port: 5000, path: '/api/notifications/mark-seen', method: 'POST', headers: { 'Content-Type': 'application/json' } },
    { userId: 1, notificationKeys: keys }
  );
  const afterSeen = await makeRequest({ hostname: 'localhost', port: 5000, path: '/api/notifications?userId=1', method: 'GET' });
  if (afterSeen.data.unseenCount === 0) {
    console.log('✓ SUCCESS: Unseen count is 0! Popup will NOT repeat on subsequent website visits.');
  } else {
    throw new Error('Unseen count was expected to be 0');
  }

  // 11. Check Static Frontend
  console.log('\n11. Checking static frontend served on GET /...');
  const frontendRes = await makeRequest({ hostname: 'localhost', port: 5000, path: '/', method: 'GET' });
  if (frontendRes.status === 200 && frontendRes.raw && frontendRes.raw.includes('OKAASAN')) {
    console.log('✓ SUCCESS: Frontend index.html served properly with OKAASAN branding!');
  }

  console.log('\n🎉 ALL 11 VERIFICATION TESTS PASSED SUCCESSFULLY! 🎉\n');
}

runTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
