const express = require('express');
const router = express.Router();
const portfolioController = require('../controllers/portfolioController');

// POST /api/portfolio/optimize - Optimize portfolio using Modern Portfolio Theory
router.post('/optimize', portfolioController.optimizePortfolio);

// POST /api/portfolio/save - Save portfolio to user profile
router.post('/save', portfolioController.savePortfolio);

// GET /api/portfolio/user/:userId - Get user portfolios
router.get('/user/:userId', portfolioController.getUserPortfolios);

// PUT /api/portfolio/rebalance/:userId/:portfolioId - Rebalance portfolio
router.put('/rebalance/:userId/:portfolioId', portfolioController.rebalancePortfolio);

module.exports = router;
