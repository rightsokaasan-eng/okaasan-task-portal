// Starts the server and executes test-app.js against it
const { spawn } = require('child_process');
const path = require('path');

const server = spawn('node', ['server.js'], {
  cwd: __dirname,
  stdio: 'inherit'
});

setTimeout(() => {
  const tests = spawn('node', ['test-app.js'], {
    cwd: __dirname,
    stdio: 'inherit'
  });

  tests.on('close', (code) => {
    console.log(`Tests exited with code: ${code}`);
    server.kill();
    process.exit(code);
  });
}, 1500);
