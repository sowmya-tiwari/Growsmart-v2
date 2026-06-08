const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const http = require('http');
require('dotenv').config();

const fundRoutes = require('./routes/funds');
const mutualFundRoutes = require('./routes/mutualFunds');
const recommendationRoutes = require('./routes/recommendations');
const sipRoutes = require('./routes/sip');
const predictionRoutes = require('./routes/predictions');
const alertRoutes = require('./routes/alerts');
const chatRoutes = require('./routes/chat');
const portfolioRoutes = require('./routes/portfolio');
const marketRoutes = require('./routes/market');
const advancedDataRoutes = require('./routes/advancedData');
const amfiRoutes = require('./routes/amfiRoutes');
const realtimeService = require('./services/realtimeService');
const fundUpdateService = require('./services/fundUpdateService');

const app = express();
const PORT = process.env.PORT || 5001;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// NO RATE LIMITING - REMOVED FOR DEVELOPMENT
// This will eliminate all 429 errors

app.use(express.json());

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smart-funds', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB connected successfully'))
.catch(err => console.error('MongoDB connection error:', err));

// Temporary test route to trigger the fund scraper manually for verification
app.post('/api/trigger-sync', async (req, res) => {
  try {
    const result = await fundUpdateService.updateFunds('manual-test');
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Routes - Use advanced data routes for better performance
app.use('/api/funds', fundRoutes);
app.use('/api/mutual-funds', mutualFundRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/sip', sipRoutes);
app.use('/api/predictions', predictionRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/advanced', advancedDataRoutes);
app.use('/api/amfi', amfiRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    port: PORT,
    message: 'Server running without rate limits'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Create HTTP server and integrate WebSocket
const server = http.createServer(app);

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`WebSocket server ready for real-time updates`);
  console.log(`🚀 Rate limiting DISABLED for development`);
  
  // Initialize WebSocket service after HTTP server is ready
  realtimeService.initialize(server);
  console.log(`Real-time stats:`, realtimeService.getStats());
  
  // Initialize fund update service
  fundUpdateService.initializeScheduledTasks();
  console.log('📈 Fund update service initialized with scheduled tasks');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  realtimeService.stopRealtimeUpdates();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  realtimeService.stopRealtimeUpdates();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

module.exports = app;
