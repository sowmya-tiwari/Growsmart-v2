const express = require('express');
const router = express.Router();
const marketController = require('../controllers/marketController');

// GET /api/market/data - Get current market data
router.get('/data', marketController.getMarketData);

// GET /api/market/indices - Get market indices list
router.get('/indices', marketController.getMarketIndices);

module.exports = router;
