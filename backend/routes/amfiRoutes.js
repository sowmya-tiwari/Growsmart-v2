const express = require('express');
const router = express.Router();
const {
  getAMFIFunds,
  getAMFIFundByCode,
  getAMFIStats,
  getAMFICategories,
  getAMFIFundHouses,
  searchAMFIFunds
} = require('../controllers/amfiController');

// Get all AMFI funds with pagination and filtering
router.get('/funds', getAMFIFunds);

// Get specific AMFI fund by code
router.get('/funds/:code', getAMFIFundByCode);

// Get AMFI statistics
router.get('/stats', getAMFIStats);

// Get AMFI categories
router.get('/categories', getAMFICategories);

// Get AMFI fund houses
router.get('/fund-houses', getAMFIFundHouses);

// Search AMFI funds
router.get('/search', searchAMFIFunds);

module.exports = router;
