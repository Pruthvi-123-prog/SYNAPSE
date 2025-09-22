#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up Smart Urban Waterlogging Risk Monitor...\n');

// Check if Node.js is installed
try {
  const nodeVersion = execSync('node --version', { encoding: 'utf8' }).trim();
  console.log(`✅ Node.js version: ${nodeVersion}`);
} catch (error) {
  console.error('❌ Node.js is not installed. Please install Node.js first.');
  process.exit(1);
}

// Install root dependencies
console.log('\n📦 Installing root dependencies...');
try {
  execSync('npm install', { stdio: 'inherit' });
  console.log('✅ Root dependencies installed');
} catch (error) {
  console.error('❌ Failed to install root dependencies');
  process.exit(1);
}

// Install backend dependencies
console.log('\n📦 Installing backend dependencies...');
try {
  execSync('cd backend && npm install', { stdio: 'inherit' });
  console.log('✅ Backend dependencies installed');
} catch (error) {
  console.error('❌ Failed to install backend dependencies');
  process.exit(1);
}

// Install frontend dependencies
console.log('\n📦 Installing frontend dependencies...');
try {
  execSync('cd frontend && npm install', { stdio: 'inherit' });
  console.log('✅ Frontend dependencies installed');
} catch (error) {
  console.error('❌ Failed to install frontend dependencies');
  process.exit(1);
}

// Generate Prisma client
console.log('\n🔧 Generating Prisma client...');
try {
  execSync('cd backend && npx prisma generate', { stdio: 'inherit' });
  console.log('✅ Prisma client generated');
} catch (error) {
  console.error('❌ Failed to generate Prisma client');
  process.exit(1);
}

// Push database schema
console.log('\n🗄️  Setting up database...');
try {
  execSync('cd backend && npx prisma db push', { stdio: 'inherit' });
  console.log('✅ Database schema created');
} catch (error) {
  console.error('❌ Failed to setup database');
  process.exit(1);
}

// Seed database
console.log('\n🌱 Seeding database...');
try {
  execSync('cd backend && node seed.js', { stdio: 'inherit' });
  console.log('✅ Database seeded with mock data');
} catch (error) {
  console.error('❌ Failed to seed database');
  process.exit(1);
}

// Create uploads directory
console.log('\n📁 Creating uploads directory...');
try {
  const uploadsDir = path.join(__dirname, 'backend', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  console.log('✅ Uploads directory created');
} catch (error) {
  console.error('❌ Failed to create uploads directory');
  process.exit(1);
}

console.log('\n🎉 Setup completed successfully!');
console.log('\n📋 Next steps:');
console.log('1. Run "npm run dev" to start both frontend and backend');
console.log('2. Open http://localhost:3000 in your browser');
console.log('3. The backend API will be available at http://localhost:5000');
console.log('\n🔧 Available commands:');
console.log('- npm run dev: Start both frontend and backend');
console.log('- npm run frontend: Start only frontend');
console.log('- npm run backend: Start only backend');
console.log('- cd backend && npx prisma studio: Open database GUI');
console.log('\nHappy coding! 🌊');


