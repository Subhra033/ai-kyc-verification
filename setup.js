#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up VeriKYC AI...\n');

// Create necessary directories
const dirs = [
  'backend/data',
  'backend/uploads',
  'backend/uploads/temp',
  'frontend/public'
];

dirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`✅ Created directory: ${dir}`);
  }
});

// Create environment files
const backendEnv = `PORT=5000
JWT_SECRET=veriky_ai_super_secret_jwt_key_2024_change_in_production
NODE_ENV=development
`;

const frontendEnv = `REACT_APP_API_URL=http://localhost:5000/api
`;

if (!fs.existsSync('backend/.env')) {
  fs.writeFileSync('backend/.env', backendEnv);
  console.log('✅ Created backend/.env');
}

if (!fs.existsSync('frontend/.env')) {
  fs.writeFileSync('frontend/.env', frontendEnv);
  console.log('✅ Created frontend/.env');
}

// Install dependencies
console.log('\n📦 Installing dependencies...\n');

try {
  console.log('Installing root dependencies...');
  execSync('npm install', { stdio: 'inherit' });
  
  console.log('\nInstalling backend dependencies...');
  execSync('cd backend && npm install', { stdio: 'inherit' });
  
  console.log('\nInstalling frontend dependencies...');
  execSync('cd frontend && npm install', { stdio: 'inherit' });
  
  console.log('\n✅ All dependencies installed successfully!');
} catch (error) {
  console.error('❌ Error installing dependencies:', error.message);
  process.exit(1);
}

console.log('\n🎉 Setup completed successfully!');
console.log('\n📋 Next steps:');
console.log('1. Start the development servers: npm run dev');
console.log('2. Open http://localhost:3000 in your browser');
console.log('3. Use demo accounts to test the application:');
console.log('   - Customer: customer1@example.com / admin123');
console.log('   - Verifier: verifier1@veritrustbank.com / admin123');
console.log('   - Admin: admin@veritrustbank.com / admin123');
console.log('\n🔧 Available commands:');
console.log('  npm run dev          - Start both frontend and backend');
console.log('  npm run server       - Start only backend');
console.log('  npm run client       - Start only frontend');
console.log('  npm run build        - Build for production'); 