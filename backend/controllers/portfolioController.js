// Use the live MutualFund collection rather than the old empty Fund collection
const Fund = require('../models/MutualFund');
const UserProfile = require('../models/UserProfile');

// Portfolio optimization using Modern Portfolio Theory
exports.optimizePortfolio = async (req, res) => {
  try {
    const {
      riskTolerance,
      investmentAmount,
      timeHorizon,
      financialGoal
    } = req.body;

    console.log('Portfolio optimization request:', { riskTolerance, investmentAmount, timeHorizon, financialGoal });

    // Get all funds for optimization
    const allFunds = await Fund.find({ isActive: true });
    console.log('Total funds found:', allFunds.length);
    
    if (!allFunds || allFunds.length === 0) {
      return res.status(404).json({ 
        error: 'No funds found for optimization',
        message: 'Please load sample funds first'
      });
    }
    
    // Filter funds based on risk tolerance
    const suitableFunds = allFunds.filter(fund => {
      if (riskTolerance === 'Low') {
        return fund.riskLevel === 'Low' || fund.category === 'Debt' || fund.category === 'Liquid';
      } else if (riskTolerance === 'Medium') {
        return fund.riskLevel === 'Medium' || fund.category === 'Hybrid';
      } else {
        return fund.riskLevel === 'High' || fund.category === 'Equity';
      }
    });

    console.log('Suitable funds after filtering:', suitableFunds.length);

    if (suitableFunds.length === 0) {
      // If no suitable funds, use all funds as fallback
      suitableFunds.push(...allFunds.slice(0, 5));
      console.log('Using fallback funds:', suitableFunds.length);
    }

    // Pre-calculate compositeScore dynamically since it doesn't exist in live scraping data
    suitableFunds.forEach(fund => {
      const return5y = fund.returns?.['5y'] || fund.returns?.['5Y'] || fund.returns?.fiveYear || 
                       fund.returns?.['3y'] || fund.returns?.['3Y'] || fund.returns?.threeYear || 0;
      const sharpeRatio = fund.sharpeRatio || fund.riskMetrics?.sharpeRatio || 1;
      // Formula to heavily weight solid long-term returns and risk-adjusted efficiency
      fund.compositeScore = (return5y * 0.6) + (sharpeRatio * 40); 
    });

    // Calculate optimal allocation using Modern Portfolio Theory
    const optimizedPortfolio = calculateOptimalAllocation(suitableFunds, investmentAmount, riskTolerance, timeHorizon);

    // Calculate portfolio metrics
    const portfolioMetrics = calculatePortfolioMetrics(optimizedPortfolio);

    res.json({
      success: true,
      portfolio: optimizedPortfolio,
      metrics: portfolioMetrics,
      assumptions: {
        riskTolerance,
        investmentAmount,
        timeHorizon,
        financialGoal,
        methodology: 'Modern Portfolio Theory + Risk Parity'
      }
    });
  } catch (error) {
    console.error('Error optimizing portfolio:', error);
    res.status(500).json({ error: 'Failed to optimize portfolio' });
  }
};

// Calculate optimal allocation using Modern Portfolio Theory
function calculateOptimalAllocation(funds, totalAmount, riskTolerance, timeHorizon) {
  // Sort funds by composite score
  const sortedFunds = funds.sort((a, b) => (b.compositeScore || 0) - (a.compositeScore || 0));
  
  // Select top 5-7 funds for diversification
  const selectedFunds = sortedFunds.slice(0, Math.min(7, funds.length));
  
  // Calculate allocation weights
  const totalScore = selectedFunds.reduce((sum, fund) => sum + (fund.compositeScore || 0), 0);
  
  const allocations = selectedFunds.map(fund => {
    const weight = (fund.compositeScore || 0) / totalScore;
    const amount = totalAmount * weight;
    
    return {
      fund: {
        _id: fund._id,
        fundName: fund.name || fund.fundName || 'Fund',
        fundHouse: fund.fundHouse,
        category: fund.category,
        riskLevel: fund.riskLevel,
        expectedReturn: fund.returns?.['5y'] || fund.returns?.['5Y'] || fund.returns?.fiveYear || fund.returns?.['3y'] || fund.returns?.['3Y'] || fund.returns?.threeYear || 12,
        expenseRatio: fund.expenseRatio || 1.5,
        sharpeRatio: fund.sharpeRatio || fund.riskMetrics?.sharpeRatio || 0.8
      },
      allocation: {
        percentage: (weight * 100).toFixed(2),
        amount: Math.round(amount),
        weight: weight
      }
    };
  });

  // Apply risk constraints
  return applyRiskConstraints(allocations, riskTolerance);
}

// Apply risk constraints to allocation
function applyRiskConstraints(allocations, riskTolerance) {
  const constrainedAllocations = [...allocations];
  
  if (riskTolerance === 'Low') {
    // Limit equity exposure to 40%
    const equityExposure = allocations
      .filter(a => a.fund.category === 'Equity')
      .reduce((sum, a) => sum + a.allocation.percentage, 0);
    
    if (equityExposure > 40) {
      // Reduce equity allocations proportionally
      const excessEquity = equityExposure - 40;
      const equityAllocations = allocations.filter(a => a.fund.category === 'Equity');
      const reductionFactor = (40 - excessEquity) / equityExposure;
      
      equityAllocations.forEach(a => {
        a.allocation.percentage *= reductionFactor;
        a.allocation.amount *= reductionFactor;
      });
    }
  } else if (riskTolerance === 'High') {
    // Ensure minimum 60% equity exposure
    const equityExposure = allocations
      .filter(a => a.fund.category === 'Equity')
      .reduce((sum, a) => sum + a.allocation.percentage, 0);
    
    if (equityExposure < 60) {
      // Increase equity allocations proportionally
      const deficitEquity = 60 - equityExposure;
      const nonEquityAllocations = allocations.filter(a => a.fund.category !== 'Equity');
      const increaseFactor = deficitEquity / (100 - equityExposure);
      
      nonEquityAllocations.forEach(a => {
        a.allocation.percentage *= (1 - increaseFactor);
        a.allocation.amount *= (1 - increaseFactor);
      });
    }
  }
  
  return constrainedAllocations;
}

// Calculate portfolio metrics
function calculatePortfolioMetrics(portfolio) {
  const totalExpectedReturn = portfolio.reduce((sum, p) => 
    sum + (p.fund.expectedReturn * p.allocation.percentage / 100), 0
  );
  
  const totalExpenseRatio = portfolio.reduce((sum, p) => 
    sum + (p.fund.expenseRatio * p.allocation.percentage / 100), 0
  );
  
  const weightedSharpeRatio = portfolio.reduce((sum, p) => 
    sum + (p.fund.sharpeRatio * p.allocation.percentage / 100), 0
  );
  
  // Calculate diversification score
  const categories = {};
  portfolio.forEach(p => {
    categories[p.fund.category] = (categories[p.fund.category] || 0) + p.allocation.percentage;
  });
  
  const diversificationScore = Object.keys(categories).length / portfolio.length;
  
  // Calculate risk-adjusted return
  const riskAdjustedReturn = totalExpectedReturn / (1 + calculatePortfolioRisk(portfolio));
  
  return {
    expectedAnnualReturn: totalExpectedReturn,
    expenseRatio: totalExpenseRatio,
    sharpeRatio: weightedSharpeRatio,
    diversificationScore: diversificationScore,
    riskAdjustedReturn: riskAdjustedReturn,
    categoryAllocation: categories
  };
}

// Calculate portfolio risk (simplified)
function calculatePortfolioRisk(portfolio) {
  // Use average standard deviation as risk measure
  const totalWeightedRisk = portfolio.reduce((sum, p) => {
    const fundRisk = p.fund.standardDeviation || p.fund.riskMetrics?.standardDeviation || 15;
    return sum + (fundRisk * p.allocation.percentage / 100) ** 2;
  }, 0);
  
  return Math.sqrt(totalWeightedRisk) / 100;
}

// Save portfolio to user profile
exports.savePortfolio = async (req, res) => {
  try {
    const { userId, portfolio, name } = req.body;
    
    await UserProfile.findOneAndUpdate(
      { userId },
      {
        $push: {
          portfolios: {
            portfolio: {
              name: name || `Portfolio ${new Date().toLocaleDateString()}`,
              allocations: portfolio,
              createdAt: new Date(),
              lastUpdated: new Date()
            }
          }
        }
      },
      { upsert: true, new: true }
    );

    res.json({
      success: true,
      message: 'Portfolio saved successfully'
    });
  } catch (error) {
    console.error('Error saving portfolio:', error);
    res.status(500).json({ error: 'Failed to save portfolio' });
  }
};

// Get user portfolios
exports.getUserPortfolios = async (req, res) => {
  try {
    const { userId } = req.params;
    
    const userProfile = await UserProfile.findOne({ userId });
    if (!userProfile) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      portfolios: userProfile.portfolios || []
    });
  } catch (error) {
    console.error('Error fetching portfolios:', error);
    res.status(500).json({ error: 'Failed to fetch portfolios' });
  }
};

// Rebalance portfolio
exports.rebalancePortfolio = async (req, res) => {
  try {
    const { userId, portfolioId } = req.params;
    const { targetAllocations } = req.body;
    
    const userProfile = await UserProfile.findOne({ userId });
    if (!userProfile) {
      return res.status(404).json({ error: 'User not found' });
    }

    const portfolio = userProfile.portfolios?.find(p => p.portfolio._id?.toString() === portfolioId);
    if (!portfolio) {
      return res.status(404).json({ error: 'Portfolio not found' });
    }

    // Update portfolio with new allocations
    portfolio.portfolio.allocations = targetAllocations;
    portfolio.portfolio.lastUpdated = new Date();
    
    await UserProfile.findOneAndUpdate(
      { userId },
      { $set: { portfolios: userProfile.portfolios } }
    );

    res.json({
      success: true,
      message: 'Portfolio rebalanced successfully',
      portfolio: portfolio.portfolio
    });
  } catch (error) {
    console.error('Error rebalancing portfolio:', error);
    res.status(500).json({ error: 'Failed to rebalance portfolio' });
  }
};
