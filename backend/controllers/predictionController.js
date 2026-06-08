const Fund = require('../models/Fund');
const { LinearRegression } = require('ml-regression');
const ss = require('simple-statistics');

// ML Prediction Controller

// Predict future NAV using Linear Regression
exports.predictNAV = async (req, res) => {
  try {
    const { fundId, predictionPeriod = 12 } = req.body;

    console.log('Prediction request:', { fundId, predictionPeriod });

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

    if (!fund.navHistory || fund.navHistory.length < 6) {
      return res.status(400).json({ error: 'Insufficient NAV history for prediction (minimum 6 months required)' });
    }

    // Prepare data for ML model
    const navData = fund.navHistory
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .map((nav, index) => ({
        x: index,
        y: nav.nav,
        date: nav.date
      }));

    // Extract features and target
    const X = navData.map(point => point.x);
    const y = navData.map(point => point.y);

    // Train Linear Regression model
    const regression = new LinearRegression(X, y);
    
    // Make predictions for future periods
    const predictions = [];
    const lastIndex = navData.length - 1;
    const lastDate = new Date(navData[lastIndex].date);
    
    for (let i = 1; i <= predictionPeriod; i++) {
      const futureIndex = lastIndex + i;
      const predictedNAV = regression.predict(futureIndex);
      const futureDate = new Date(lastDate);
      futureDate.setMonth(futureDate.getMonth() + i);
      
      predictions.push({
        month: i,
        date: futureDate,
        predictedNAV: Math.round(predictedNAV * 100) / 100,
        confidence: calculateConfidence(fund, i)
      });
    }

    // Calculate model performance metrics
    const r2 = regression.score(X, y);
    const mse = calculateMSE(y, X.map(x => regression.predict(x)));
    const rmse = Math.sqrt(mse);

    // Calculate predicted returns
    const currentNAV = navData[lastIndex].y;
    const finalPredictedNAV = predictions[predictions.length - 1].predictedNAV;
    const predictedReturn = ((finalPredictedNAV - currentNAV) / currentNAV) * 100;
    const annualizedReturn = (Math.pow(finalPredictedNAV / currentNAV, 12 / predictionPeriod) - 1) * 100;

    // Generate prediction summary
    const summary = {
      fundId: fund._id,
      fundName: fund.fundName,
      currentNAV,
      predictionPeriod,
      predictedNAV: finalPredictedNAV,
      predictedReturn: Math.round(predictedReturn * 100) / 100,
      annualizedReturn: Math.round(annualizedReturn * 100) / 100,
      modelAccuracy: {
        r2: Math.round(r2 * 10000) / 10000,
        mse: Math.round(mse * 10000) / 10000,
        rmse: Math.round(rmse * 10000) / 10000
      },
      riskLevel: fund.riskLevel,
      historicalReturns: fund.returns
    };

    res.json({
      summary,
      predictions,
      historicalData: navData.slice(-12), // Last 12 months for context
      disclaimer: generateDisclaimer(fund, r2)
    });
  } catch (error) {
    console.error('Error predicting NAV:', error);
    res.status(500).json({ error: 'Failed to generate prediction' });
  }
};

// Predict returns using multiple factors
exports.predictReturns = async (req, res) => {
  try {
    const { fundId, timeHorizon = 12 } = req.body;

    if (!fundId) {
      return res.status(400).json({ error: 'fundId is required' });
    }

    const fund = await Fund.findById(fundId);
    
    if (!fund) {
      return res.status(404).json({ error: 'Fund not found' });
    }

    // Multi-factor prediction model
    const factors = {
      historicalReturns: fund.returns.fiveYear / 100,
      sharpeRatio: fund.riskMetrics.sharpeRatio,
      expenseRatio: fund.expenseRatio / 100,
      volatility: fund.riskMetrics.standardDeviation / 100,
      beta: fund.riskMetrics.beta,
      alpha: fund.riskMetrics.alpha / 100
    };

    // Calculate weighted prediction
    const weights = {
      historicalReturns: 0.4,
      sharpeRatio: 0.2,
      expenseRatio: -0.15, // Negative impact
      volatility: -0.1,    // Negative impact
      beta: 0.1,
      alpha: 0.05
    };

    let predictedAnnualReturn = 0;
    Object.keys(factors).forEach(factor => {
      predictedAnnualReturn += factors[factor] * weights[factor];
    });

    // Adjust for market conditions (simplified)
    const marketAdjustment = getMarketAdjustment();
    predictedAnnualReturn += marketAdjustment;

    // Calculate confidence intervals
    const volatility = factors.volatility;
    const confidenceInterval = volatility * 2; // 95% confidence interval (2 standard deviations)

    // Project returns for different time horizons
    const projections = [
      {
        horizon: '1 Year',
        expectedReturn: predictedAnnualReturn * 100,
        lowerBound: (predictedAnnualReturn - confidenceInterval) * 100,
        upperBound: (predictedAnnualReturn + confidenceInterval) * 100,
        confidence: 'Medium'
      },
      {
        horizon: '3 Years',
        expectedReturn: predictedAnnualReturn * 100 * 3,
        lowerBound: (predictedAnnualReturn - confidenceInterval * 0.8) * 100 * 3,
        upperBound: (predictedAnnualReturn + confidenceInterval * 0.8) * 100 * 3,
        confidence: 'High'
      },
      {
        horizon: '5 Years',
        expectedReturn: predictedAnnualReturn * 100 * 5,
        lowerBound: (predictedAnnualReturn - confidenceInterval * 0.6) * 100 * 5,
        upperBound: (predictedAnnualReturn + confidenceInterval * 0.6) * 100 * 5,
        confidence: 'High'
      }
    ];

    res.json({
      fundId: fund._id,
      fundName: fund.fundName,
      factors,
      weights,
      marketAdjustment,
      projections,
      riskAssessment: assessRisk(fund, predictedAnnualReturn),
      disclaimer: 'Predictions are based on historical data and statistical models. Actual returns may vary significantly.'
    });
  } catch (error) {
    console.error('Error predicting returns:', error);
    res.status(500).json({ error: 'Failed to predict returns' });
  }
};

// Batch predictions for multiple funds
exports.batchPredict = async (req, res) => {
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
        
        if (!fund || !fund.navHistory || fund.navHistory.length < 6) {
          continue; // Skip funds with insufficient data
        }

        // Simple prediction using historical growth rate
        const navData = fund.navHistory.sort((a, b) => new Date(a.date) - new Date(b.date));
        const recentGrowth = calculateRecentGrowth(navData);
        const currentNAV = navData[navData.length - 1].nav;
        
        const predictedNAV = currentNAV * Math.pow(1 + recentGrowth, predictionPeriod / 12);
        const predictedReturn = ((predictedNAV - currentNAV) / currentNAV) * 100;

        predictions.push({
          fundId: fund._id,
          fundName: fund.fundName,
          category: fund.category,
          currentNAV,
          predictedNAV: Math.round(predictedNAV * 100) / 100,
          predictedReturn: Math.round(predictedReturn * 100) / 100,
          confidence: 'Medium',
          riskLevel: fund.riskLevel
        });
      } catch (error) {
        console.error(`Error predicting for fund ${fundId}:`, error);
        continue;
      }
    }

    // Sort by predicted return
    predictions.sort((a, b) => b.predictedReturn - a.predictedReturn);

    res.json({
      predictions,
      predictionPeriod,
      processedAt: new Date(),
      disclaimer: 'Batch predictions use simplified models. Individual fund predictions may be more accurate.'
    });
  } catch (error) {
    console.error('Error in batch prediction:', error);
    res.status(500).json({ error: 'Failed to generate batch predictions' });
  }
};

// Helper functions

function calculateMSE(actual, predicted) {
  if (actual.length !== predicted.length) return Infinity;
  
  const squaredErrors = actual.map((val, i) => Math.pow(val - predicted[i], 2));
  return ss.mean(squaredErrors);
}

function calculateConfidence(fund, monthsAhead) {
  // Confidence decreases with time and volatility
  const baseConfidence = 0.85;
  const volatility = fund?.riskMetrics?.standardDeviation || 15; // Default to 15 if not available
  const volatilityPenalty = volatility * 0.01;
  const timePenalty = monthsAhead * 0.01;
  
  const confidence = Math.max(0.3, baseConfidence - volatilityPenalty - timePenalty);
  return Math.round(confidence * 100) / 100;
}

function calculateRecentGrowth(navData) {
  if (navData.length < 2) return 0;
  
  const recentData = navData.slice(-6); // Last 6 months
  const firstNAV = recentData[0].nav;
  const lastNAV = recentData[recentData.length - 1].nav;
  const months = recentData.length - 1;
  
  return Math.pow(lastNAV / firstNAV, 1 / months) - 1;
}

function getMarketAdjustment() {
  // Simplified market adjustment (in real app, would use market indices)
  const marketSentiment = 0.02; // 2% positive adjustment
  return marketSentiment;
}

function assessRisk(fund, predictedReturn) {
  const riskFactors = {
    volatility: fund?.riskMetrics?.standardDeviation || 15,
    beta: fund?.riskMetrics?.beta || 1,
    category: fund?.category || 'Equity',
    predictedVolatility: Math.abs(predictedReturn - (fund?.returns?.fiveYear || 12) / 100)
  };

  let riskScore = 0;
  
  if (riskFactors.volatility > 15) riskScore += 2;
  else if (riskFactors.volatility > 10) riskScore += 1;
  
  if (riskFactors.beta > 1.2) riskScore += 2;
  else if (riskFactors.beta > 0.8) riskScore += 1;
  
  if (riskFactors.category === 'Equity') riskScore += 1;
  else if (riskFactors.category === 'Liquid') riskScore -= 1;
  
  if (riskFactors.predictedVolatility > 0.1) riskScore += 1;

  if (riskScore >= 4) return 'High';
  if (riskScore >= 2) return 'Medium';
  return 'Low';
}

function generateDisclaimer(fund, r2) {
  let disclaimer = 'This prediction is based on historical NAV data and statistical models. ';
  
  if (r2 < 0.7) {
    disclaimer += 'The model has low accuracy (R² < 0.7) and predictions may be unreliable. ';
  } else if (r2 < 0.85) {
    disclaimer += 'The model has moderate accuracy. ';
  } else {
    disclaimer += 'The model shows good historical accuracy. ';
  }
  
  disclaimer += `Past performance does not guarantee future results. ${fund.fundName} is subject to market risks. `;
  disclaimer += 'Please consult with a financial advisor before making investment decisions.';
  
  return disclaimer;
}
