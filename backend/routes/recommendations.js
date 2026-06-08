const express = require('express');
const router = express.Router();
const recommendationController = require('../controllers/recommendationController');

// POST /api/recommendations - Get personalized recommendations
router.post('/', recommendationController.getRecommendations);

// POST /api/recommendations/profile - Save user profile
router.post('/profile', recommendationController.saveUserProfile);

// GET /api/recommendations/profile/:userId - Get user profile
router.get('/profile/:userId', recommendationController.getUserProfile);

// POST /api/recommendations/watchlist - Add fund to watchlist
router.post('/watchlist', recommendationController.addToWatchlist);

// DELETE /api/recommendations/watchlist - Remove fund from watchlist
router.delete('/watchlist', recommendationController.removeFromWatchlist);

module.exports = router;
