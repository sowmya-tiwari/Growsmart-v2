const express = require('express');
const router = express.Router();
const alertController = require('../controllers/alertController');

// GET /api/alerts - Get all alerts
router.get('/', alertController.getAlerts);

// GET /api/alerts/summary - Get alert summary
router.get('/summary', alertController.getAlertSummary);

// POST /api/alerts/generate/underperformance - Generate underperformance alerts
router.post('/generate/underperformance', alertController.generateUnderperformanceAlerts);

// POST /api/alerts/generate/expense - Generate expense alerts
router.post('/generate/expense', alertController.generateExpenseAlerts);

// POST /api/alerts/generate/nav-decline - Generate NAV decline alerts
router.post('/generate/nav-decline', alertController.generateNAVDeclineAlerts);

// POST /api/alerts/generate/all - Generate all types of alerts
router.post('/generate/all', alertController.generateAllAlerts);

// PUT /api/alerts/:alertId/read - Mark alert as read
router.put('/:alertId/read', alertController.markAsRead);

// PUT /api/alerts/mark-read - Mark multiple alerts as read
router.put('/mark-read', alertController.markMultipleAsRead);

// DELETE /api/alerts/:alertId - Delete alert
router.delete('/:alertId', alertController.deleteAlert);

module.exports = router;
