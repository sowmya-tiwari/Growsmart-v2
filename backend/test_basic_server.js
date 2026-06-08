const express = require('express');
const cors = require('cors');

console.log('🚀 Starting Basic Server Test...');

const app = express();
const PORT = 5001;

// Basic middleware
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  console.log('📊 Health check requested');
  res.json({ 
    status: 'OK', 
    timestamp: new Date(),
    port: PORT,
    message: 'Basic server is running',
    cors: 'Enabled'
  });
});

// Test endpoint
app.get('/api/test', (req, res) => {
  console.log('🔧 API test requested');
  res.json({ 
    message: 'API is working',
    timestamp: new Date(),
    server: 'Express.js',
    method: 'GET',
    headers: req.headers
  });
});

// POST test endpoint
app.post('/api/test', (req, res) => {
  console.log('📝 POST test requested:', req.body);
  res.json({ 
    message: 'POST API is working',
    timestamp: new Date(),
    received: req.body,
    server: 'Express.js'
  });
});

// Mock mutual funds endpoint
app.get('/api/mutual-funds', (req, res) => {
  console.log('📊 Mutual funds requested');
  const mockFunds = [
    {
      _id: '1',
      name: 'HDFC Top 100 Fund',
      fundHouse: 'HDFC Mutual Fund',
      category: 'Large Cap',
      nav: 856.45,
      returns: { '1y': 15.2, '3y': 42.3, '5y': 67.8 },
      aum: 28456.78,
      riskLevel: 'Medium'
    },
    {
      _id: '2',
      name: 'Axis Bluechip Fund',
      fundHouse: 'Axis Mutual Fund',
      category: 'Large Cap',
      nav: 45.67,
      returns: { '1y': 18.7, '3y': 38.9, '5y': 62.4 },
      aum: 31245.67,
      riskLevel: 'Medium'
    },
    {
      _id: '3',
      name: 'SBI Small Cap Fund',
      fundHouse: 'SBI Mutual Fund',
      category: 'Small Cap',
      nav: 145.89,
      returns: { '1y': 24.3, '3y': 58.7, '5y': 78.9 },
      aum: 9876.54,
      riskLevel: 'High'
    }
  ];
  
  res.json({
    success: true,
    funds: mockFunds,
    pagination: {
      currentPage: 1,
      totalPages: 1,
      totalFunds: mockFunds.length
    },
    lastUpdated: new Date()
  });
});

// Mock chat endpoint
app.post('/api/chat', (req, res) => {
  console.log('💬 Chat request:', req.body);
  const { message, userId } = req.body;
  
  const responses = {
    'hello': 'Hello! I\'m your mutual fund assistant. How can I help you today?',
    'recommend': 'Based on current data, I recommend HDFC Top 100 Fund and Axis Bluechip Fund for stable returns.',
    'default': 'I can help you with mutual fund recommendations, SIP calculations, and market insights.'
  };
  
  const lowerMessage = message.toLowerCase();
  let response = responses.default;
  
  if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
    response = responses.hello;
  } else if (lowerMessage.includes('recommend') || lowerMessage.includes('suggest')) {
    response = responses.recommend;
  }
  
  res.json({
    message: response,
    intent: 'GENERAL',
    confidence: 0.8,
    suggestions: ['Top performing funds', 'SIP calculator', 'Risk assessment'],
    timestamp: new Date(),
    aiProvider: 'rules'
  });
});

// Chat status endpoint
app.get('/api/chat/status', (req, res) => {
  console.log('🔍 Chat status requested');
  res.json({
    openai: !!process.env.OPENAI_API_KEY,
    gemini: !!process.env.GEMINI_API_KEY,
    available: false,
    provider: 'rules'
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use('*', (req, res) => {
  console.log('❌ 404 for:', req.method, req.originalUrl);
  res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Basic server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔧 Test endpoint: http://localhost:${PORT}/api/test`);
  console.log(`📊 Mutual funds: http://localhost:${PORT}/api/mutual-funds`);
  console.log(`💬 Chat endpoint: http://localhost:${PORT}/api/chat`);
  console.log(`🔍 Chat status: http://localhost:${PORT}/api/chat/status`);
  console.log('\n✅ Server is ready for testing!');
  console.log('🌐 Open browser and test the endpoints above');
});

module.exports = app;
