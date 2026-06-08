const fs = require('fs');
const path = require('path');

console.log('🔍 DIAGNOSING SYSTEM ISSUES\n');

// Check required files
console.log('📁 Checking required files...');
const requiredFiles = [
  'server.js',
  'package.json',
  '.env',
  'models/MutualFund.js',
  'controllers/enhancedChatController.js',
  'routes/chat.js',
  'routes/mutualFunds.js'
];

let filesOK = true;
requiredFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`✅ ${file} exists`);
  } else {
    console.log(`❌ ${file} missing`);
    filesOK = false;
  }
});

// Check dependencies
console.log('\n📦 Checking dependencies...');
try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const requiredDeps = ['express', 'mongoose', 'cors', 'axios', 'ws'];
  
  requiredDeps.forEach(dep => {
    if (packageJson.dependencies && packageJson.dependencies[dep]) {
      console.log(`✅ ${dep} in package.json`);
    } else {
      console.log(`❌ ${dep} missing from package.json`);
    }
  });
} catch (error) {
  console.log('❌ Cannot read package.json');
}

// Check environment variables
console.log('\n🔧 Checking environment...');
try {
  require('dotenv').config();
  
  const envVars = {
    'PORT': process.env.PORT || 5001,
    'MONGODB_URI': process.env.MONGODB_URI || 'mongodb://localhost:27017/smart-funds',
    'FRONTEND_URL': process.env.FRONTEND_URL || 'http://localhost:3000',
    'OPENAI_API_KEY': process.env.OPENAI_API_KEY ? 'Set' : 'Not set',
    'GEMINI_API_KEY': process.env.GEMINI_API_KEY ? 'Set' : 'Not set'
  };
  
  Object.entries(envVars).forEach(([key, value]) => {
    console.log(`${key}: ${value}`);
  });
} catch (error) {
  console.log('❌ Error checking environment:', error.message);
}

// Check if mutual funds data exists
console.log('\n📊 Checking mutual funds data...');
try {
  const scraperDir = path.join(__dirname, 'scraper');
  const dataFile = path.join(scraperDir, 'moneycontrol_mutual_funds.json');
  
  if (fs.existsSync(dataFile)) {
    const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    console.log(`✅ Found ${data.length} mutual funds in database`);
  } else {
    console.log('❌ No mutual funds data found - need to run scraper');
  }
} catch (error) {
  console.log('❌ Error checking funds data:', error.message);
}

// Create fix script
console.log('\n🔧 CREATING AUTOMATIC FIX SCRIPT...');

const fixScript = `
@echo off
echo ========================================
echo Automatic System Fix
echo ========================================
echo.

cd /d "%~dp0"

echo Step 1: Installing missing dependencies...
call npm install express mongoose cors axios ws helmet express-rate-limit

echo.
echo Step 2: Creating .env file if missing...
if not exist .env (
  copy .env.example .env
  echo ✅ .env file created
) else (
  echo ✅ .env file already exists
)

echo.
echo Step 3: Loading mutual funds data...
if exist scraper\\moneycontrol_mutual_funds.json (
  echo ✅ Mutual funds data exists
  node load_funds.js
) else (
  echo ❌ No funds data - running scraper...
  cd scraper
  python quick_scraper.py
  cd ..
  node load_funds.js
)

echo.
echo Step 4: Starting server...
echo Server will start on port 5001
echo.
node server.js

pause
`;

fs.writeFileSync('fix_system.bat', fixScript);
console.log('✅ Created fix_system.bat');

// Create simple test server
const simpleServer = `
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 5001;

// Basic middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date(),
    port: PORT,
    message: 'Server is running'
  });
});

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ 
    message: 'API is working',
    timestamp: new Date(),
    server: 'Express.js'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(\`🚀 Simple server running on port \${PORT}\`);
  console.log(\`📊 Health check: http://localhost:\${PORT}/health\`);
  console.log(\`🔧 Test endpoint: http://localhost:\${PORT}/api/test\`);
});

module.exports = app;
`;

fs.writeFileSync('simple_server.js', simpleServer);
console.log('✅ Created simple_server.js for testing');

console.log('\n🎯 DIAGNOSIS COMPLETE');
console.log('📋 Next steps:');
console.log('1. Run: fix_system.bat');
console.log('2. If that fails, run: node simple_server.js');
console.log('3. Check browser: http://localhost:5001/health');
console.log('4. Check browser: http://localhost:5001/api/test');
