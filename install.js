#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Installing Workflow Automation Platform dependencies...\n');

// Function to run command and log output
function runCommand(command, cwd = process.cwd()) {
  console.log(`📦 Running: ${command}`);
  try {
    execSync(command, { 
      stdio: 'inherit', 
      cwd,
      env: { ...process.env, NODE_ENV: 'development' }
    });
    console.log('✅ Success\n');
  } catch (error) {
    console.error(`❌ Error running: ${command}`);
    console.error(error.message);
    process.exit(1);
  }
}

// Install dependencies for each package
const packages = ['shared', 'backend', 'frontend'];

// Install root dependencies first
console.log('📦 Installing root dependencies...');
runCommand('npm install --ignore-scripts');

// Install shared package first (no dependencies to build)
console.log('📦 Installing shared package dependencies...');
runCommand('npm install', path.join(process.cwd(), 'packages', 'shared'));

// Build shared package
console.log('🔨 Building shared package...');
runCommand('npm run build', path.join(process.cwd(), 'packages', 'shared'));

// Install backend dependencies
console.log('📦 Installing backend dependencies...');
runCommand('npm install', path.join(process.cwd(), 'packages', 'backend'));

// Install frontend dependencies
console.log('📦 Installing frontend dependencies...');
runCommand('npm install', path.join(process.cwd(), 'packages', 'frontend'));

console.log('🎉 Installation complete!\n');
console.log('Next steps:');
console.log('1. Copy .env.example files and configure your environment');
console.log('2. Set up your MySQL database');
console.log('3. Set up Redis');
console.log('4. Run: npm run dev');
console.log('\n📚 See README.md for detailed setup instructions.');