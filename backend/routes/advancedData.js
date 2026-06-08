const express = require('express');
const router = express.Router();
const simpleDataController = require('../controllers/simpleDataController');

// Enhanced mutual funds endpoint with simple caching
router.get('/mutual-funds', simpleDataController.getMutualFunds);

// Enhanced categories endpoint
router.get('/categories', simpleDataController.getCategories);

// Enhanced fund houses endpoint
router.get('/fund-houses', simpleDataController.getFundHouses);

// Enhanced top performers endpoint
router.get('/top-performers', simpleDataController.getTopPerformers);

// Enhanced market stats endpoint
router.get('/market-stats', simpleDataController.getMarketStats);

// Enhanced compare funds endpoint
router.post('/compare-funds', simpleDataController.compareFunds);

// Test database endpoint
router.get('/test-db', simpleDataController.testDatabase);

// Cache management endpoints
router.post('/cache/clear', (req, res) => {
  const { key } = req.body;
  simpleDataController.clearCache(key);
  res.json({ success: true, message: key ? `Cache cleared for ${key}` : 'All cache cleared' });
});

router.get('/cache/stats', (req, res) => {
  const stats = simpleDataController.getCacheStats();
  res.json({ success: true, ...stats });
});

module.exports = router;
