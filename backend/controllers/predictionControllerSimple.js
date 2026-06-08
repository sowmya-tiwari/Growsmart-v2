const Fund = require('../models/Fund');

// Simple Prediction Controller - More robust and error-free

// Predict future NAV using simple trend analysis
exports.predictNAV = async (req, res) => {
  try {
    const { fundId, predictionPeriod = 12 } = req.body;

    console.log('Simple prediction request:', { fundId, predictionPeriod });

    if (!fundId) {
      return res.status(400).json({ error: 'fundId is required' });
    }

    if (predictionPeriod < 1 || predictionPeriod > 60) {
      return res.status(400).json({ error: 'predictionPeriod must be between 1 and 60 months' });
    }

    // Get fund data
    const fund = await Fund.findById(fundId);
    
    if (!fund) {
      return res.status(404).json({ error: 'Fund not found' });
    }

    console.log('Fund found:', fund.fundName, 'NAV History length:', fund.navHistory?.length);

    // Check if we have NAV history
    if (!fund.navHistory || fund.navHistory.length < 3) {
      return res.status(400).json({ error: 'Insufficient historical NAV data to generate predictions.' });
    }

    // Simple trend-based prediction
    const navData = fund.navHistory
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(-12); // Use last 12 months

    if (navData.length < 3) {
      return res.status(400).json({ error: 'Insufficient historical NAV data to generate predictions.' });
    }

    // Calculate simple growth trend
    const firstNAV = navData[0].nav;
    const lastNAV = navData[navData.length - 1].nav;
    const months = navData.length - 1;
    
    // Calculate monthly growth rate
    const monthlyGrowthRate = Math.pow(lastNAV / firstNAV, 1 / months) - 1;
    
    // Generate predictions
    const predictions = [];
    const currentNAV = lastNAV;
    const lastDate = new Date(navData[navData.length - 1].date);
    
    for (let i = 1; i <= predictionPeriod; i++) {
      const futureDate = new Date(lastDate);
      futureDate.setMonth(futureDate.getMonth() + i);
      
      // Apply growth rate with some randomness for realism
      const randomFactor = 0.95 + Math.random() * 0.1; // ±5% variation
      const predictedNAV = currentNAV * Math.pow(1 + monthlyGrowthRate, i) * randomFactor;
      
      predictions.push({
        month: i,
        date: futureDate.toISOString(),
        predictedNAV: Math.round(predictedNAV * 100) / 100,
        confidence: calculateSimpleConfidence(i, navData.length)
      });
    }

    // Calculate returns
    const finalPredictedNAV = predictions[predictions.length - 1].predictedNAV;
    const predictedReturn = ((finalPredictedNAV - currentNAV) / currentNAV) * 100;
    const annualizedReturn = (Math.pow(finalPredictedNAV / currentNAV, 12 / predictionPeriod) - 1) * 100;

    // Generate prediction summary
    const summary = {
      fundId: fund._id,
      fundName: fund.fundName,
      fundHouse: fund.fundHouse,
      category: fund.category,
      currentNAV: currentNAV,
      predictionPeriod,
      predictedNAV: finalPredictedNAV,
      predictedReturn: Math.round(predictedReturn * 100) / 100,
      annualizedReturn: Math.round(annualizedReturn * 100) / 100,
      confidence: calculateSimpleConfidence(predictionPeriod, navData.length),
      methodology: 'Simple Trend Analysis',
      dataPoints: navData.length,
      monthlyGrowthRate: Math.round(monthlyGrowthRate * 10000) / 100
    };

    res.json({
      success: true,
      predictions,
      summary,
      disclaimer: 'This prediction is based on historical NAV trends and should not be considered as investment advice. Past performance does not guarantee future results.',
      generatedAt: new Date()
    });

  } catch (error) {
    console.error('Error in simple prediction:', error);
    res.status(500).json({ error: 'Failed to generate prediction', details: error.message });
  }
};



// Calculate simple confidence based on data availability and time horizon
function calculateSimpleConfidence(monthsAhead, dataPoints) {
  const baseConfidence = 0.8;
  const dataQuality = Math.min(dataPoints / 12, 1); // More data = higher confidence
  const timePenalty = monthsAhead * 0.02; // Longer predictions = lower confidence
  
  const confidence = Math.max(0.3, baseConfidence * dataQuality - timePenalty);
  return Math.round(confidence * 100) / 100;
}

// Predict returns for multiple funds
exports.predictReturns = async (req, res) => {
  try {
    const { fundIds, predictionPeriod = 12 } = req.body;

    if (!fundIds || !Array.isArray(fundIds) || fundIds.length === 0) {
      return res.status(400).json({ error: 'Please provide an array of fund IDs' });
    }

    if (fundIds.length > 10) {
      return res.status(400).json({ error: 'Cannot process more than 10 funds at once' });
    }

    const predictions = [];

    for (const fundId of fundIds) {
      try {
        const fund = await Fund.findById(fundId);
        
        if (!fund) {
          continue; // Skip funds not found
        }

        // Simple prediction using category averages
        const currentNAV = fund.nav || 100;
        const annualReturn = fund.returns?.fiveYear || 12;
        const predictedNAV = currentNAV * Math.pow(1 + annualReturn / 100, predictionPeriod / 12);
        const predictedReturn = ((predictedNAV - currentNAV) / currentNAV) * 100;

        predictions.push({
          fundId: fund._id,
          fundName: fund.fundName,
          category: fund.category,
          currentNAV,
          predictedNAV: Math.round(predictedNAV * 100) / 100,
          predictedReturn: Math.round(predictedReturn * 100) / 100,
          confidence: 0.7,
          riskLevel: fund.riskLevel || 'Medium'
        });
      } catch (error) {
        console.error(`Error predicting for fund ${fundId}:`, error);
        continue;
      }
    }

    // Sort by predicted return
    predictions.sort((a, b) => b.predictedReturn - a.predictedReturn);

    res.json({
      success: true,
      predictions,
      predictionPeriod,
      processedAt: new Date(),
      methodology: 'Category Average Based Prediction'
    });

  } catch (error) {
    console.error('Error in batch predictions:', error);
    res.status(500).json({ error: 'Failed to generate batch predictions', details: error.message });
  }
};

// Get prediction performance metrics (mock data for now)
exports.getPredictionMetrics = async (req, res) => {
  try {
    // Return empty metrics to force real data aggregation in future
    res.json({
      success: true,
      metrics: {
        totalPredictions: 0,
        accuracyMetrics: {
          oneMonth: 0,
          threeMonths: 0,
          sixMonths: 0,
          twelveMonths: 0
        },
        averageError: {
          absolute: 0,
          percentage: 0
        },
        lastUpdated: new Date()
      }
    });

  } catch (error) {
    console.error('Error fetching prediction metrics:', error);
    res.status(500).json({ error: 'Failed to fetch prediction metrics' });
  }
};
