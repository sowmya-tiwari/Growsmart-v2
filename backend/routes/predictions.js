const express = require('express');
const router = express.Router();
const predictionController = require('../controllers/predictionControllerSimple');

// POST /api/predictions/nav - Predict future NAV
router.post('/nav', predictionController.predictNAV);

// POST /api/predictions/returns - Predict returns using multi-factor model
router.post('/returns', predictionController.predictReturns);

// POST /api/predictions/batch - Batch predictions for multiple funds
router.post('/batch', predictionController.predictReturns);

// GET /api/predictions/metrics - Get prediction performance metrics
router.get('/metrics', predictionController.getPredictionMetrics);

module.exports = router;
