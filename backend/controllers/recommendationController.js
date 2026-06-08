// Use the live MutualFund collection rather than the old empty Fund collection
const Fund = require('../models/MutualFund');
const UserProfile = require('../models/UserProfile');

// Get personalized recommendations based on user profile
exports.getRecommendations = async (req, res) => {
  try {
    const {
      riskTolerance,
      investmentHorizon,
      monthlyInvestment,
      financialGoal,
      age,
      annualIncome
    } = req.body;

    // Validate required fields
    if (!riskTolerance || !investmentHorizon || !monthlyInvestment || !financialGoal) {
      return res.status(400).json({ 
        error: 'Missing required fields: riskTolerance, investmentHorizon, monthlyInvestment, financialGoal' 
      });
    }

    // Determine preferred categories based on risk tolerance
    let preferredCategories = [];
    let categoryWeights = {};

    switch (riskTolerance) {
      case 'Low':
        preferredCategories = ['Debt', 'Liquid', 'Hybrid'];
        categoryWeights = { 'Debt': 0.5, 'Liquid': 0.3, 'Hybrid': 0.2 };
        break;
      case 'Medium':
        preferredCategories = ['Hybrid', 'Equity', 'Debt'];
        categoryWeights = { 'Hybrid': 0.4, 'Equity': 0.4, 'Debt': 0.2 };
        break;
      case 'High':
        preferredCategories = ['Equity', 'Hybrid', 'ELSS'];
        categoryWeights = { 'Equity': 0.6, 'Hybrid': 0.25, 'ELSS': 0.15 };
        break;
      default:
        preferredCategories = ['Equity', 'Hybrid', 'Debt'];
        categoryWeights = { 'Equity': 0.4, 'Hybrid': 0.3, 'Debt': 0.3 };
    }

    // Adjust weights based on investment horizon
    if (investmentHorizon === 'Short') {
      // Favor less volatile funds for short term
      categoryWeights['Liquid'] = (categoryWeights['Liquid'] || 0) + 0.2;
      categoryWeights['Debt'] = (categoryWeights['Debt'] || 0) + 0.1;
      categoryWeights['Equity'] = Math.max(0, (categoryWeights['Equity'] || 0) - 0.2);
    } else if (investmentHorizon === 'Long') {
      // Favor equity for long term
      categoryWeights['Equity'] = (categoryWeights['Equity'] || 0) + 0.2;
      categoryWeights['ELSS'] = (categoryWeights['ELSS'] || 0) + 0.1;
      categoryWeights['Liquid'] = Math.max(0, (categoryWeights['Liquid'] || 0) - 0.15);
    }

    // Get funds from preferred categories
    const fundsList = await Fund.find({
      category: { $in: preferredCategories },
      isActive: true
    });

    // Score funds based on user preferences
    const scoredFunds = fundsList.map(fund => {
      // Data format normalization
      const returns1y = fund.returns?.['1y'] || fund.returns?.['1Y'] || fund.returns?.oneYear || 0;
      const returns3y = fund.returns?.['3y'] || fund.returns?.['3Y'] || fund.returns?.threeYear || 0;
      const returns5y = fund.returns?.['5y'] || fund.returns?.['5Y'] || fund.returns?.fiveYear || returns3y || returns1y || 12; // Fallback
      
      const sharpeRatio = fund.sharpeRatio || fund.riskMetrics?.sharpeRatio || 1;
      const standardDeviation = fund.standardDeviation || fund.riskMetrics?.standardDeviation || 15;
      
      // Dynamic base score (Composite Score missing from live DB)
      let score = (returns5y * 0.6) + (sharpeRatio * 40);
      
      // Adjust score based on category preference
      const categoryWeight = categoryWeights[fund.category] || 0;
      score *= (1 + categoryWeight);
      
      // Adjust score based on risk tolerance
      if (riskTolerance === 'Low' && fund.riskLevel === 'Low') {
        score *= 1.2;
      } else if (riskTolerance === 'High' && fund.riskLevel === 'High') {
        score *= 1.15;
      } else if (riskTolerance === 'Medium' && fund.riskLevel === 'Medium') {
        score *= 1.1;
      }
      
      // Penalize high expense ratios
      if (fund.expenseRatio > 1.5) {
        score *= 0.9;
      } else if (fund.expenseRatio > 1.0) {
        score *= 0.95;
      }
      
      // Bonus for good Sharpe ratio
      if (sharpeRatio > 1.0) {
        score *= 1.1;
      }
      
      // Bonus for consistent returns
      if (returns5y > 12 && returns3y > 10) {
        score *= 1.05;
      }
      
      return {
        ...fund.toObject(),
        recommendationScore: score,
        normalizedReturns: {
          oneYear: returns1y,
          threeYear: returns3y,
          fiveYear: returns5y
        },
        normalizedRisk: {
          sharpeRatio: sharpeRatio,
          standardDeviation: standardDeviation
        }
      };
    });

    // Sort by recommendation score
    scoredFunds.sort((a, b) => b.recommendationScore - a.recommendationScore);

    // Get top recommendations
    const topRecommendations = scoredFunds.slice(0, 5);

    // Generate portfolio allocation
    const portfolioAllocation = generatePortfolioAllocation(
      topRecommendations, 
      monthlyInvestment, 
      riskTolerance,
      investmentHorizon
    );

    // Generate explanations
    const explanations = topRecommendations.map(fund => ({
      fundId: fund._id,
      fundName: fund.name || fund.fundName || "Fund",
      reasons: generateFundReasons(fund, riskTolerance, investmentHorizon),
      riskLevel: fund.riskLevel,
      expectedReturns: fund.normalizedReturns.fiveYear,
      expenseRatio: fund.expenseRatio,
      sharpeRatio: fund.normalizedRisk.sharpeRatio
    }));

    res.json({
      recommendations: topRecommendations,
      portfolioAllocation,
      explanations,
      userProfile: {
        riskTolerance,
        investmentHorizon,
        monthlyInvestment,
        financialGoal,
        preferredCategories
      },
      generatedAt: new Date()
    });
  } catch (error) {
    console.error('Error generating recommendations:', error, error.stack);
    res.status(500).json({ error: 'Failed to generate recommendations' });
  }
};

// Generate portfolio allocation
function generatePortfolioAllocation(funds, monthlyInvestment, riskTolerance, investmentHorizon) {
  if (funds.length === 0) return [];

  let allocation = [];
  
  if (riskTolerance === 'Low') {
    // Conservative allocation
    allocation = [
      { fundId: funds[0]?._id, percentage: 40, amount: monthlyInvestment * 0.4 },
      { fundId: funds[1]?._id, percentage: 30, amount: monthlyInvestment * 0.3 },
      { fundId: funds[2]?._id, percentage: 30, amount: monthlyInvestment * 0.3 }
    ];
  } else if (riskTolerance === 'Medium') {
    // Balanced allocation
    allocation = [
      { fundId: funds[0]?._id, percentage: 35, amount: monthlyInvestment * 0.35 },
      { fundId: funds[1]?._id, percentage: 35, amount: monthlyInvestment * 0.35 },
      { fundId: funds[2]?._id, percentage: 20, amount: monthlyInvestment * 0.2 },
      { fundId: funds[3]?._id, percentage: 10, amount: monthlyInvestment * 0.1 }
    ];
  } else {
    // Aggressive allocation
    allocation = [
      { fundId: funds[0]?._id, percentage: 40, amount: monthlyInvestment * 0.4 },
      { fundId: funds[1]?._id, percentage: 30, amount: monthlyInvestment * 0.3 },
      { fundId: funds[2]?._id, percentage: 20, amount: monthlyInvestment * 0.2 },
      { fundId: funds[3]?._id, percentage: 10, amount: monthlyInvestment * 0.1 }
    ];
  }

  return allocation.filter(item => item.fundId);
}

// Generate fund-specific reasons
function generateFundReasons(fund, riskTolerance, investmentHorizon) {
  const reasons = [];
  
  const returns5y = fund.normalizedReturns?.fiveYear || fund.returns?.['5y'] || fund.returns?.['5Y'] || fund.returns?.fiveYear || 0;
  const returns3y = fund.normalizedReturns?.threeYear || fund.returns?.['3y'] || fund.returns?.['3Y'] || fund.returns?.threeYear || 0;
  const returns1y = fund.normalizedReturns?.oneYear || fund.returns?.['1y'] || fund.returns?.['1Y'] || fund.returns?.oneYear || 0;
  const sharpeRatio = fund.normalizedRisk?.sharpeRatio || fund.sharpeRatio || fund.riskMetrics?.sharpeRatio || 0;
  const standardDeviation = fund.normalizedRisk?.standardDeviation || fund.standardDeviation || fund.riskMetrics?.standardDeviation || 0;

  // Return-based reasons
  if (returns5y > 15) {
    reasons.push('Excellent 5-year historical returns');
  } else if (returns5y > 12) {
    reasons.push('Consistent good performance');
  }
  
  // Risk-based reasons
  if (sharpeRatio > 1.0) {
    reasons.push('High risk-adjusted returns (Sharpe Ratio > 1.0)');
  }
  
  if (standardDeviation < 10 && riskTolerance === 'Low') {
    reasons.push('Low volatility suitable for conservative investors');
  }
  
  // Expense ratio reasons
  if (fund.expenseRatio < 0.5) {
    reasons.push('Very low expense ratio increases net returns');
  } else if (fund.expenseRatio < 1.0) {
    reasons.push('Reasonable expense ratio');
  }
  
  // AUM-based reasons
  if (fund.aum > 100000000000) { // > 10,000 crore
    reasons.push('Large AUM indicates investor trust and stability');
  }
  
  // Category-specific reasons
  if (fund.category === 'Equity' && investmentHorizon === 'Long') {
    reasons.push('Equity fund ideal for long-term wealth creation');
  } else if (fund.category === 'Debt' && riskTolerance === 'Low') {
    reasons.push('Debt fund provides stability for risk-averse investors');
  } else if (fund.category === 'Hybrid') {
    reasons.push('Hybrid fund offers balanced risk-return profile');
  }
  
  // Consistency reasons
  if (returns5y > 10 && returns3y > 8 && returns1y > 6) {
    reasons.push('Consistent performance across different time periods');
  }
  
  return reasons.length > 0 ? reasons : ['Well-performing fund with good fundamentals'];
}

// Save user profile
exports.saveUserProfile = async (req, res) => {
  try {
    const {
      userId,
      riskTolerance,
      investmentHorizon,
      monthlyInvestment,
      financialGoal,
      age,
      annualIncome,
      preferredCategories
    } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const userProfile = await UserProfile.findOneAndUpdate(
      { userId },
      {
        userId,
        riskTolerance,
        investmentHorizon,
        monthlyInvestment,
        financialGoal,
        age,
        annualIncome,
        preferredCategories,
        lastRecommendationDate: new Date()
      },
      { upsert: true, new: true }
    );

    res.json({
      message: 'User profile saved successfully',
      profile: userProfile
    });
  } catch (error) {
    console.error('Error saving user profile:', error);
    res.status(500).json({ error: 'Failed to save user profile' });
  }
};

// Get user profile
exports.getUserProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const userProfile = await UserProfile.findOne({ userId })
      .populate('watchlist')
      .populate('portfolio.fundId')
      .populate('recommendationsHistory.funds.fundId');

    if (!userProfile) {
      return res.status(404).json({ error: 'User profile not found' });
    }

    res.json(userProfile);
  } catch (error) {
    console.error('Error fetching user profile:', error);
    res.status(500).json({ error: 'Failed to fetch user profile' });
  }
};

// Add fund to watchlist
exports.addToWatchlist = async (req, res) => {
  try {
    const { userId, fundId } = req.body;
    
    if (!userId || !fundId) {
      return res.status(400).json({ error: 'userId and fundId are required' });
    }

    const userProfile = await UserProfile.findOneAndUpdate(
      { userId },
      { 
        $addToSet: { watchlist: fundId }
      },
      { new: true }
    ).populate('watchlist');

    res.json({
      message: 'Fund added to watchlist',
      watchlist: userProfile.watchlist
    });
  } catch (error) {
    console.error('Error adding to watchlist:', error);
    res.status(500).json({ error: 'Failed to add fund to watchlist' });
  }
};

// Remove fund from watchlist
exports.removeFromWatchlist = async (req, res) => {
  try {
    const { userId, fundId } = req.body;
    
    if (!userId || !fundId) {
      return res.status(400).json({ error: 'userId and fundId are required' });
    }

    const userProfile = await UserProfile.findOneAndUpdate(
      { userId },
      { 
        $pull: { watchlist: fundId }
      },
      { new: true }
    ).populate('watchlist');

    res.json({
      message: 'Fund removed from watchlist',
      watchlist: userProfile.watchlist
    });
  } catch (error) {
    console.error('Error removing from watchlist:', error);
    res.status(500).json({ error: 'Failed to remove fund from watchlist' });
  }
};
