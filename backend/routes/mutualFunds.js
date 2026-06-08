const express = require('express');
const router = express.Router();
const mutualFundController = require('../controllers/mutualFundController');

// GET /api/mutual-funds - Get all funds with advanced filtering
router.get('/', mutualFundController.getAllFunds);

// GET /api/mutual-funds/categories - Get available categories
router.get('/categories', mutualFundController.getCategories);

// GET /api/mutual-funds/categories-summary - Get categories summary with stats
router.get('/categories-summary', mutualFundController.getCategoriesSummary);

// GET /api/mutual-funds/top-performers - Get top performing funds
router.get('/top-performers', mutualFundController.getTopPerformers);

// GET /api/mutual-funds/search - Search funds
router.get('/search', mutualFundController.searchFunds);

// GET /api/mutual-funds/fund-houses - Get available fund houses
router.get('/fund-houses', mutualFundController.getFundHouses);

// GET /api/mutual-funds/market-stats - Get market statistics
router.get('/market-stats', mutualFundController.getMarketStats);

// POST /api/mutual-funds/scrape - Scrape and update funds from external sources
router.post('/scrape', mutualFundController.scrapeAndUpdateFunds);

// POST /api/mutual-funds/load-sample - Load sample data (development)
router.post('/load-sample', mutualFundController.loadSampleData);

// GET /api/mutual-funds/:id - Get fund by ID
router.get('/:id', mutualFundController.getFundById);

module.exports = router;
