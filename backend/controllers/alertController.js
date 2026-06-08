const Fund = require('../models/Fund');
const Alert = require('../models/Alert');

// Smart Alerts Controller

// Generate alerts for underperforming funds
exports.generateUnderperformanceAlerts = async (req, res) => {
  try {
    const { threshold = 5 } = req.query; // Percentage threshold for underperformance
    
    // Get all active funds
    const funds = await Fund.find({ isActive: true });
    const alerts = [];

    for (const fund of funds) {
      // Calculate category averages for comparison
      const categoryFunds = funds.filter(f => f.category === fund.category && f._id.toString() !== fund._id.toString());
      
      if (categoryFunds.length === 0) continue;

      const avgCategoryReturns = categoryFunds.reduce((sum, f) => sum + (f.returns.fiveYear || 0), 0) / categoryFunds.length;
      const performanceGap = avgCategoryReturns - (fund.returns.fiveYear || 0);

      // Check if fund is underperforming
      if (performanceGap > threshold) {
        // Find better alternatives
        const alternatives = categoryFunds
          .filter(f => (f.returns.fiveYear || 0) > (fund.returns.fiveYear || 0))
          .sort((a, b) => (b.returns.fiveYear || 0) - (a.returns.fiveYear || 0))
          .slice(0, 3);

        const alert = new Alert({
          fundId: fund._id,
          alertType: 'UNDERPERFORMING',
          title: `${fund.fundName} Underperforming`,
          message: `This fund is underperforming by ${performanceGap.toFixed(2)}% compared to ${fund.category} category average.`,
          severity: performanceGap > 10 ? 'High' : 'Medium',
          actionRequired: true,
          suggestedAction: 'Consider switching to better performing funds in the same category',
          alternativeFundId: alternatives[0]?._id,
          metadata: {
            currentValue: fund.returns.fiveYear || 0,
            benchmarkValue: avgCategoryReturns,
            percentageDifference: performanceGap
          }
        });

        alerts.push(alert);
      }
    }

    // Save alerts to database
    const savedAlerts = await Alert.insertMany(alerts);

    res.json({
      message: `Generated ${savedAlerts.length} underperformance alerts`,
      alerts: savedAlerts
    });
  } catch (error) {
    console.error('Error generating underperformance alerts:', error);
    res.status(500).json({ error: 'Failed to generate alerts' });
  }
};

// Generate alerts for high expense ratios
exports.generateExpenseAlerts = async (req, res) => {
  try {
    const { threshold = 1.5 } = req.query; // Expense ratio threshold
    
    const funds = await Fund.find({ isActive: true });
    const alerts = [];

    for (const fund of funds) {
      if (fund.expenseRatio > threshold) {
        // Find cheaper alternatives
        const cheaperAlternatives = await Fund.find({
          category: fund.category,
          expenseRatio: { $lt: fund.expenseRatio },
          isActive: true,
          _id: { $ne: fund._id }
        }).sort({ expenseRatio: 1, compositeScore: -1 }).limit(3);

        const severity = fund.expenseRatio > 2 ? 'High' : 'Medium';
        
        const alert = new Alert({
          fundId: fund._id,
          alertType: 'HIGH_EXPENSE',
          title: `High Expense Ratio Alert`,
          message: `${fund.fundName} has a high expense ratio of ${fund.expenseRatio}%. Consider lower-cost alternatives.`,
          severity,
          actionRequired: true,
          suggestedAction: 'Switch to funds with lower expense ratios to maximize returns',
          alternativeFundId: cheaperAlternatives[0]?._id,
          metadata: {
            currentValue: fund.expenseRatio,
            benchmarkValue: threshold,
            percentageDifference: fund.expenseRatio - threshold
          }
        });

        alerts.push(alert);
      }
    }

    const savedAlerts = await Alert.insertMany(alerts);

    res.json({
      message: `Generated ${savedAlerts.length} expense alerts`,
      alerts: savedAlerts
    });
  } catch (error) {
    console.error('Error generating expense alerts:', error);
    res.status(500).json({ error: 'Failed to generate expense alerts' });
  }
};

// Generate NAV decline alerts
exports.generateNAVDeclineAlerts = async (req, res) => {
  try {
    const { declineThreshold = 10 } = req.query; // Percentage decline threshold
    
    const funds = await Fund.find({ isActive: true });
    const alerts = [];

    for (const fund of funds) {
      if (!fund.navHistory || fund.navHistory.length < 2) continue;

      const navHistory = fund.navHistory.sort((a, b) => new Date(a.date) - new Date(b.date));
      const recentNAV = navHistory[navHistory.length - 1].nav;
      const previousNAV = navHistory[navHistory.length - 2].nav;
      
      const declinePercentage = ((previousNAV - recentNAV) / previousNAV) * 100;

      if (declinePercentage > declineThreshold) {
        const alert = new Alert({
          fundId: fund._id,
          alertType: 'NAV_DECLINE',
          title: `NAV Decline Alert`,
          message: `${fund.fundName} NAV declined by ${declinePercentage.toFixed(2)}% in the recent period.`,
          severity: declinePercentage > 15 ? 'High' : 'Medium',
          actionRequired: true,
          suggestedAction: 'Monitor the fund closely and consider rebalancing if decline continues',
          metadata: {
            currentValue: recentNAV,
            previousValue: previousNAV,
            percentageDifference: declinePercentage
          }
        });

        alerts.push(alert);
      }
    }

    const savedAlerts = await Alert.insertMany(alerts);

    res.json({
      message: `Generated ${savedAlerts.length} NAV decline alerts`,
      alerts: savedAlerts
    });
  } catch (error) {
    console.error('Error generating NAV decline alerts:', error);
    res.status(500).json({ error: 'Failed to generate NAV decline alerts' });
  }
};

// Get all alerts for a user
exports.getAlerts = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      severity, 
      alertType, 
      isRead = false 
    } = req.query;

    // Build filter
    const filter = {};
    if (severity) filter.severity = severity;
    if (alertType) filter.alertType = alertType;
    if (isRead !== undefined) filter.isRead = isRead === 'true';

    const skip = (page - 1) * limit;

    const alerts = await Alert.find(filter)
      .populate('fundId', 'fundName category fundHouse')
      .populate('alternativeFundId', 'fundName category')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Alert.countDocuments(filter);

    // Get alert statistics
    const stats = await Alert.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          unread: { $sum: { $cond: [{ $eq: ['$isRead', false] }, 1, 0] } },
          critical: { $sum: { $cond: [{ $eq: ['$severity', 'Critical'] }, 1, 0] } },
          high: { $sum: { $cond: [{ $eq: ['$severity', 'High'] }, 1, 0] } },
          medium: { $sum: { $cond: [{ $eq: ['$severity', 'Medium'] }, 1, 0] } },
          low: { $sum: { $cond: [{ $eq: ['$severity', 'Low'] }, 1, 0] } }
        }
      }
    ]);

    res.json({
      alerts,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalAlerts: total,
        limit: parseInt(limit)
      },
      stats: stats[0] || {
        total: 0,
        unread: 0,
        critical: 0,
        high: 0,
        medium: 0,
        low: 0
      }
    });
  } catch (error) {
    console.error('Error fetching alerts:', error);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
};

// Mark alert as read
exports.markAsRead = async (req, res) => {
  try {
    const { alertId } = req.params;
    
    const alert = await Alert.findByIdAndUpdate(
      alertId,
      { isRead: true },
      { new: true }
    ).populate('fundId', 'fundName category');

    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    res.json({
      message: 'Alert marked as read',
      alert
    });
  } catch (error) {
    console.error('Error marking alert as read:', error);
    res.status(500).json({ error: 'Failed to mark alert as read' });
  }
};

// Mark multiple alerts as read
exports.markMultipleAsRead = async (req, res) => {
  try {
    const { alertIds } = req.body;
    
    if (!alertIds || !Array.isArray(alertIds) || alertIds.length === 0) {
      return res.status(400).json({ error: 'Please provide valid alert IDs' });
    }

    const result = await Alert.updateMany(
      { _id: { $in: alertIds } },
      { isRead: true }
    );

    res.json({
      message: `Marked ${result.modifiedCount} alerts as read`,
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Error marking alerts as read:', error);
    res.status(500).json({ error: 'Failed to mark alerts as read' });
  }
};

// Delete alert
exports.deleteAlert = async (req, res) => {
  try {
    const { alertId } = req.params;
    
    const alert = await Alert.findByIdAndDelete(alertId);
    
    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    res.json({
      message: 'Alert deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting alert:', error);
    res.status(500).json({ error: 'Failed to delete alert' });
  }
};

// Get alert summary
exports.getAlertSummary = async (req, res) => {
  try {
    const summary = await Alert.aggregate([
      {
        $group: {
          _id: '$alertType',
          count: { $sum: 1 },
          unread: { $sum: { $cond: [{ $eq: ['$isRead', false] }, 1, 0] } },
          highSeverity: { $sum: { $cond: [{ $eq: ['$severity', 'High'] }, 1, 0] } },
          criticalSeverity: { $sum: { $cond: [{ $eq: ['$severity', 'Critical'] }, 1, 0] } }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const totalStats = await Alert.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          unread: { $sum: { $cond: [{ $eq: ['$isRead', false] }, 1, 0] } },
          actionRequired: { $sum: { $cond: ['$actionRequired', 1, 0] } }
        }
      }
    ]);

    res.json({
      summary,
      total: totalStats[0] || { total: 0, unread: 0, actionRequired: 0 }
    });
  } catch (error) {
    console.error('Error fetching alert summary:', error);
    res.status(500).json({ error: 'Failed to fetch alert summary' });
  }
};

// Generate all types of alerts
exports.generateAllAlerts = async (req, res) => {
  try {
    console.log('Generating all alerts...');
    
    // Get all funds
    const funds = await Fund.find({ isActive: true });
    
    if (!funds || funds.length === 0) {
      return res.json({
        success: true,
        message: 'No funds found to generate alerts',
        totalAlerts: 0
      });
    }

    const alerts = [];
    
    // Generate simple alerts based on fund data
    for (const fund of funds) {
      try {
        // Check for high expense ratio
        if (fund.expenseRatio && fund.expenseRatio > 2.0) {
          alerts.push({
            fundId: fund._id,
            fundName: fund.fundName,
            alertType: 'HIGH_EXPENSE',
            severity: 'medium',
            title: 'High Expense Ratio Alert',
            message: `${fund.fundName} has a high expense ratio of ${fund.expenseRatio}%`,
            recommendation: 'Consider switching to a lower expense ratio fund',
            createdAt: new Date(),
            isRead: false
          });
        }

        // Check for underperformance (simple check)
        if (fund.returns?.fiveYear && fund.returns.fiveYear < 8) {
          alerts.push({
            fundId: fund._id,
            fundName: fund.fundName,
            alertType: 'UNDERPERFORMING',
            severity: 'high',
            title: 'Underperformance Alert',
            message: `${fund.fundName} has low 5-year returns of ${fund.returns.fiveYear}%`,
            recommendation: 'Review performance and consider alternatives',
            createdAt: new Date(),
            isRead: false
          });
        }

        // Check for high risk
        if (fund.riskLevel === 'High') {
          alerts.push({
            fundId: fund._id,
            fundName: fund.fundName,
            alertType: 'HIGH_RISK',
            severity: 'medium',
            title: 'High Risk Alert',
            message: `${fund.fundName} is categorized as high risk`,
            recommendation: 'Ensure this matches your risk tolerance',
            createdAt: new Date(),
            isRead: false
          });
        }

      } catch (error) {
        console.error(`Error generating alert for fund ${fund.fundName}:`, error);
        continue;
      }
    }

    // Save alerts to database
    if (alerts.length > 0) {
      try {
        await Alert.insertMany(alerts);
      } catch (dbError) {
        console.error('Error saving alerts to database:', dbError);
        // Continue even if saving fails
      }
    }

    res.json({
      success: true,
      message: `Generated ${alerts.length} alerts successfully`,
      totalAlerts: alerts.length,
      alertsGenerated: alerts.length
    });

  } catch (error) {
    console.error('Error generating all alerts:', error);
    res.status(500).json({ error: 'Failed to generate alerts', details: error.message });
  }
};
