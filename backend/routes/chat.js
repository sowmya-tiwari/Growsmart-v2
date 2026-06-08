const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');

// POST /api/chat - Process chat message
router.post('/', chatController.processChat);

// GET /api/chat/status - Check AI service status
router.get('/status', (req, res) => {
  res.json({
    openai: !!process.env.OPENAI_API_KEY,
    gemini: !!process.env.GEMINI_API_KEY,
    available: !!(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY),
    provider: process.env.OPENAI_API_KEY ? 'openai' : process.env.GEMINI_API_KEY ? 'gemini' : 'rules'
  });
});

module.exports = router;
