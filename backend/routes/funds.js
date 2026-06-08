const express = require('express');
const router = express.Router();
const fundController = require('../controllers/fundController');

// GET /api/funds - Get all funds with filtering and pagination
router.get('/', fundController.getAllFunds);

// GET /api/funds/top - Get top performing funds
router.get('/top', fundController.getTopFunds);

// GET /api/funds/search - Search funds
router.get('/search', fundController.searchFunds);

// GET /api/funds/categories - Get fund categories
router.get('/categories', fundController.getCategories);

// GET /api/funds/categories-summary - Get fund categories summary
router.get('/categories-summary', fundController.getCategoriesSummary);

// POST /api/funds/compare - Compare multiple funds
router.post('/compare', fundController.compareFunds);

// POST /api/funds/load-sample - Load sample data (development only)
router.post('/load-sample', fundController.loadSampleData);

// GET /api/funds/:id - Get fund by ID
router.get('/:id', fundController.getFundById);

// GET /api/funds/:id/performance - Get fund performance history
router.get('/:id/performance', fundController.getFundPerformance);

// GET /api/funds/market - Get real-time market data
router.get('/market', fundController.getMarketData);

// POST /api/funds/sync - Sync funds with AMFI data
router.post('/sync', fundController.syncFunds);

// GET /api/funds/:fundCode/news - Get fund news and updates
router.get('/:fundCode/news', fundController.getFundNews);

// GET /api/funds/sectors - Get sector performance
router.get('/sectors', fundController.getSectorPerformance);

module.exports = router;
