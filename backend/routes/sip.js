const express = require('express');
const router = express.Router();
const sipController = require('../controllers/sipController');

// POST /api/sip/calculate - Calculate SIP returns
router.post('/calculate', sipController.calculateSIP);

// POST /api/sip/lumpsum - Calculate lumpsum returns
router.post('/lumpsum', sipController.calculateLumpsum);

// POST /api/sip/target - Calculate required investment for target amount
router.post('/target', sipController.calculateTargetAmount);

// POST /api/sip/compare - Compare different investment scenarios
router.post('/compare', sipController.compareInvestments);

module.exports = router;
