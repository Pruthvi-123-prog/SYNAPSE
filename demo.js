#!/usr/bin/env node

const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🎬 Starting Smart Urban Waterlogging Risk Monitor Demo...\n');

// Check if setup has been completed
const backendDb = path.join(__dirname, 'backend', 'dev.db');
if (!fs.existsSync(backendDb)) {
  console.log('❌ Database not found. Please run setup first:');
  console.log('   node setup.js\n');
  process.exit(1);
}

console.log('✅ Database found, starting demo...\n');

// Start backend
console.log('🚀 Starting backend server...');
const backend = spawn('npm', ['run', 'backend'], {
  cwd: __dirname,
  stdio: 'pipe'
});

backend.stdout.on('data', (data) => {
  const output = data.toString();
  if (output.includes('Backend server running')) {
    console.log('✅ Backend server started');
    
    // Start frontend after backend is ready
    setTimeout(() => {
      console.log('🌐 Starting frontend...');
      const frontend = spawn('npm', ['run', 'frontend'], {
        cwd: __dirname,
        stdio: 'pipe'
      });
      
      frontend.stdout.on('data', (data) => {
        const output = data.toString();
        if (output.includes('Local:')) {
          console.log('✅ Frontend started');
          console.log('\n🎉 Demo is ready!');
          console.log('📱 Open your browser and go to: http://localhost:3000');
          console.log('🔧 Backend API: http://localhost:5000');
          console.log('\n💡 Demo features to try:');
          console.log('1. Adjust rainfall intensity and duration sliders');
          console.log('2. Click "Run Simulation" to see flood risk');
          console.log('3. Click on road segments to view details');
          console.log('4. Use the + button to submit a citizen report');
          console.log('5. Check the sidebar for top risky segments');
          console.log('\nPress Ctrl+C to stop the demo');
        }
      });
      
      frontend.stderr.on('data', (data) => {
        console.error('Frontend error:', data.toString());
      });
      
      // Handle cleanup
      process.on('SIGINT', () => {
        console.log('\n🛑 Stopping demo...');
        backend.kill();
        frontend.kill();
        process.exit(0);
      });
      
    }, 2000);
  }
});

backend.stderr.on('data', (data) => {
  console.error('Backend error:', data.toString());
});

// Handle cleanup
process.on('SIGINT', () => {
  console.log('\n🛑 Stopping demo...');
  backend.kill();
  process.exit(0);
});


