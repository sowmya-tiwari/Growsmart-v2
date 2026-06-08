const Fund = require('../models/MutualFund');
const amfiService = require('../services/amfiService');
const mfApiService = require('../services/mfApiService');
const sampleFunds = require('../data/sampleFunds');

// Get all funds with filtering and pagination
exports.getAllFunds = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      category,
      riskLevel,
      sortBy = 'compositeScore',
      sortOrder = 'desc',
      search
    } = req.query;

    // Always use local database (removed MF API integration)
    console.log('📊 Fetching funds from local database...');
    
    let funds = await getFundsFromDB(category, riskLevel, search);

    // Apply sorting
    const sortField = sortBy || 'compositeScore';
    funds.sort((a, b) => {
      let aValue, bValue;
      
      switch (sortField) {
        case 'fundName':
          aValue = a.fundName?.toLowerCase() || '';
          bValue = b.fundName?.toLowerCase() || '';
          break;
        case 'nav':
          aValue = a.nav || 0;
          bValue = b.nav || 0;
          break;
        case 'changePercent':
          aValue = a.changePercent || 0;
          bValue = b.changePercent || 0;
          break;
        case 'aum':
          aValue = a.aum || 0;
          bValue = b.aum || 0;
          break;
        case 'marketCap':
          aValue = a.marketCapValue || 0;
          bValue = b.marketCapValue || 0;
          break;
        default:
          aValue = a.compositeScore || 0;
          bValue = b.compositeScore || 0;
      }
      
      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    // Apply pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedFunds = funds.slice(startIndex, endIndex);

    // Get market cap breakdown
    const marketCapBreakdown = getMarketCapBreakdown(funds);

    res.json({
      success: true,
      funds: paginatedFunds,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(funds.length / limit),
        totalFunds: funds.length,
        hasNext: endIndex < funds.length,
        hasPrev: page > 1
      },
      filters: {
        category,
        riskLevel,
        search,
        sortBy,
        sortOrder
      },
      marketCapBreakdown,
      source: 'Local Database'
    });

  } catch (error) {
    console.error('Error fetching funds:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch funds',
      message: error.message
    });
  }
};

// Helper function to get funds from database
async function getFundsFromDB(category, riskLevel, search) {
  const filter = { isActive: true };
  
  if (category) {
    filter.category = category;
  }
  
  if (riskLevel) {
    filter.riskLevel = riskLevel;
  }
  
  if (search) {
    filter.$text = { $search: search };
  }

  return await Fund.find(filter).sort({ compositeScore: -1 });
}

// Sync funds from MF API
exports.syncFundsFromMFApi = async (req, res) => {
  try {
    console.log('Starting sync with MF API...');
    
    // Fetch funds from MF API
    const funds = await mfApiService.fetchAllMutualFunds();
    
    // Clear existing funds
    await Fund.deleteMany({});
    
    // Insert new funds
    await Fund.insertMany(funds);
    
    console.log(`Successfully synced ${funds.length} funds from MF API`);
    
    res.json({
      success: true,
      message: `Successfully synced ${funds.length} funds from MF API`,
      fundsSynced: funds.length,
      marketCapBreakdown: getMarketCapBreakdown(funds)
    });

  } catch (error) {
    console.error('Error syncing funds from MF API:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to sync funds from MF API',
      message: error.message
    });
  }
};

// Get market cap breakdown
exports.getMarketCapBreakdown = async (req, res) => {
  try {
    let funds;
    
    // Try to get from MF API first
    try {
      funds = await mfApiService.fetchAllMutualFunds();
    } catch (error) {
      funds = await Fund.find({ isActive: true });
    }
    
    const breakdown = getMarketCapBreakdown(funds);
    
    res.json({
      success: true,
      breakdown,
      totalFunds: funds.length
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to get market cap breakdown'
    });
  }
};

// Helper function to get market cap breakdown
function getMarketCapBreakdown(funds) {
  const breakdown = {
    'Small Cap': 0,
    'Mid Cap': 0,
    'Large Cap': 0,
    'Mega Cap': 0,
    'Other': 0
  };

  funds.forEach(fund => {
    const cap = fund.marketCap || 'Other';
    if (breakdown.hasOwnProperty(cap)) {
      breakdown[cap]++;
    } else {
      breakdown['Other']++;
    }
  });

  return breakdown;
}

// Get fund by ID with full details
exports.getFundById = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Validate ObjectId format
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid fund ID format' 
      });
    }

    // Check if ID is a valid ObjectId
    const mongoose = require('mongoose');
    const ObjectId = mongoose.Types.ObjectId;
    
    let fund;
    try {
      fund = await Fund.findById(id);
    } catch (error) {
      console.error('Error finding fund:', error);
      return res.status(500).json({ 
        success: false, 
        error: 'Database error while fetching fund' 
      });
    }
    
    if (!fund) {
      return res.status(404).json({ 
        success: false, 
        error: 'Fund not found' 
      });
    }

    res.json({
      success: true,
      data: fund
    });
  } catch (error) {
    console.error('Error in getFundById:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch fund',
      message: error.message 
    });
  }
};

// Get top performing funds
exports.getTopFunds = async (req, res) => {
  try {
    const { limit = 10, category, riskLevel } = req.query;
    
    const filter = { isActive: true };
    
    if (category) {
      filter.category = category;
    }
    
    if (riskLevel) {
      filter.riskLevel = riskLevel;
    }

    const topFunds = await Fund.find(filter)
      .sort({ compositeScore: -1 })
      .limit(parseInt(limit))
      .select('-navHistory');

    res.json(topFunds);
  } catch (error) {
    console.error('Error fetching top funds:', error);
    res.status(500).json({ error: 'Failed to fetch top funds' });
  }
};

// Compare multiple funds
exports.compareFunds = async (req, res) => {
  try {
    const { fundIds } = req.body;
    
    if (!fundIds || !Array.isArray(fundIds) || fundIds.length < 2) {
      return res.status(400).json({ error: 'Please provide at least 2 fund IDs to compare' });
    }

    if (fundIds.length > 5) {
      return res.status(400).json({ error: 'Cannot compare more than 5 funds at once' });
    }

    const funds = await Fund.find({ 
      _id: { $in: fundIds },
      isActive: true 
    });

    if (funds.length !== fundIds.length) {
      return res.status(404).json({ error: 'One or more funds not found' });
    }

    // Calculate comparison metrics
    const comparison = funds.map(fund => ({
      _id: fund._id,
      name: fund.name,
      category: fund.category,
      fundHouse: fund.fundHouse,
      riskLevel: fund.riskLevel,
      returns: fund.returns,
      expenseRatio: fund.expenseRatio,
      nav: fund.nav,
      aum: fund.aum,
      fundType: fund.fundType,
      taxBenefit: fund.taxBenefit,
      sharpeRatio: fund.sharpeRatio,
      sortinoRatio: fund.sortinoRatio,
      alpha: fund.alpha,
      beta: fund.beta,
      standardDeviation: fund.standardDeviation,
      maxDrawdown: fund.maxDrawdown,
      upsideCapture: fund.upsideCapture,
      downsideCapture: fund.downsideCapture,
      lastUpdated: fund.lastUpdated
    }));

    res.json({
      funds: comparison,
      comparisonDate: new Date()
    });
  } catch (error) {
    console.error('Error comparing funds:', error);
    res.status(500).json({ error: 'Failed to compare funds' });
  }
};

// Search funds
exports.searchFunds = async (req, res) => {
  try {
    const { q, limit = 20 } = req.query;
    
    if (!q || q.trim().length < 2) {
      return res.status(400).json({ error: 'Search query must be at least 2 characters' });
    }

    const funds = await Fund.find({
      $and: [
        { isActive: true },
        {
          $or: [
            { fundName: { $regex: q, $options: 'i' } },
            { fundHouse: { $regex: q, $options: 'i' } },
            { category: { $regex: q, $options: 'i' } },
            { benchmark: { $regex: q, $options: 'i' } }
          ]
        }
      ]
    })
    .limit(parseInt(limit))
    .select('-navHistory');

    res.json(funds);
  } catch (error) {
    console.error('Error searching funds:', error);
    res.status(500).json({ error: 'Failed to search funds' });
  }
};

// Get fund categories
exports.getCategories = async (req, res) => {
  try {
    console.log('📊 Fetching categories from local database...');
    
    // Always use local database (removed MF API integration)
    const dbFunds = await Fund.find({ isActive: true }).distinct('category');
    const categories = dbFunds.map(cat => ({ 
      name: cat, 
      count: 0 // Count can be calculated if needed
    }));
    
    console.log(`✅ Successfully fetched ${categories.length} categories from database`);

    res.json({
      success: true,
      categories,
      source: 'Local Database'
    });

  } catch (error) {
    console.error('Error in getCategories:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch categories',
      message: error.message
    });
  }
};

// Get fund categories summary
exports.getCategoriesSummary = async (req, res) => {
  try {
    const summary = await Fund.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          avgReturns: { $avg: '$returns.fiveYear' },
          avgExpenseRatio: { $avg: '$expenseRatio' },
          avgRisk: { $avg: '$riskMetrics.standardDeviation' },
          totalAUM: { $sum: '$aum' }
        }
      },
      { $sort: { count: -1 } }
    ]);

    res.json(summary);
  } catch (error) {
    console.error('Error fetching categories summary:', error);
    res.status(500).json({ error: 'Failed to fetch categories summary' });
  }
};

// Load sample data (for development)
exports.loadSampleData = async (req, res) => {
  try {
    // Clear existing data
    await Fund.deleteMany({});
    
    // Insert sample funds
    const insertedFunds = await Fund.insertMany(sampleFunds);
    
    console.log(`Loaded ${insertedFunds.length} sample funds`);
    
    res.json({
      message: 'Sample data loaded successfully',
      count: insertedFunds.length
    });
  } catch (error) {
    console.error('Error loading sample data:', error);
    res.status(500).json({ error: 'Failed to load sample data' });
  }
};

// Get fund performance history
exports.getFundPerformance = async (req, res) => {
  try {
    const { id } = req.params;
    const { period = '1Y' } = req.query;
    
    const fund = await Fund.findById(id);
    
    if (!fund) {
      return res.status(404).json({ error: 'Fund not found' });
    }

    // Filter navHistory based on period
    const now = new Date();
    let startDate = new Date();
    
    switch (period) {
      case '1M':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case '3M':
        startDate.setMonth(now.getMonth() - 3);
        break;
      case '6M':
        startDate.setMonth(now.getMonth() - 6);
        break;
      case '1Y':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      case '3Y':
        startDate.setFullYear(now.getFullYear() - 3);
        break;
      case '5Y':
        startDate.setFullYear(now.getFullYear() - 5);
        break;
      default:
        startDate.setFullYear(now.getFullYear() - 1);
    }

    const filteredNavHistory = fund.navHistory.filter(
      nav => new Date(nav.date) >= startDate
    );

    res.json({
      fundId: fund._id,
      fundName: fund.fundName,
      period,
      navHistory: filteredNavHistory,
      currentNav: fund.navHistory[fund.navHistory.length - 1]?.nav || 0,
      returns: fund.returns
    });
  } catch (error) {
    console.error('Error fetching fund performance:', error);
    res.status(500).json({ error: 'Failed to fetch fund performance' });
  }
};

// Get real-time market data
exports.getMarketData = async (req, res) => {
  try {
    const marketData = await amfiService.getMarketIndices();
    res.json({
      success: true,
      data: marketData,
      lastUpdated: new Date()
    });
  } catch (error) {
    console.error('Error fetching market data:', error);
    res.status(500).json({ error: 'Failed to fetch market data' });
  }
};

// Sync funds with AMFI data
exports.syncFunds = async (req, res) => {
  try {
    const amfiFunds = await amfiService.getAllFunds();
    
    // Update or create funds in database
    for (const amfiFund of amfiFunds) {
      await Fund.findOneAndUpdate(
        { fundCode: amfiFund.fundCode },
        amfiFund,
        { upsert: true, new: true }
      );
    }

    res.json({
      success: true,
      message: `Successfully synced ${amfiFunds.length} funds`,
      count: amfiFunds.length
    });
  } catch (error) {
    console.error('Error syncing funds:', error);
    res.status(500).json({ error: 'Failed to sync funds' });
  }
};

// Get fund news and updates
exports.getFundNews = async (req, res) => {
  try {
    const { fundCode } = req.params;
    
    // Mock news data - in production, this would fetch from financial news APIs
    const news = [
      {
        id: 1,
        title: 'Fund Manager Discusses Q4 Performance',
        summary: 'The fund manager discusses strong performance in Q4 2024 and outlook for 2025...',
        source: 'Economic Times',
        date: new Date(Date.now() - 86400000).toISOString(),
        sentiment: 'positive',
        importance: 'high'
      },
      {
        id: 2,
        title: 'Regulatory Changes Impact Fund Category',
        summary: 'Recent SEBI regulations may affect the fund\'s investment strategy...',
        source: 'Business Standard',
        date: new Date(Date.now() - 172800000).toISOString(),
        sentiment: 'neutral',
        importance: 'medium'
      }
    ];

    res.json({
      success: true,
      fundCode,
      news,
      lastUpdated: new Date()
    });
  } catch (error) {
    console.error('Error fetching fund news:', error);
    res.status(500).json({ error: 'Failed to fetch fund news' });
  }
};

// Get sector performance
exports.getSectorPerformance = async (req, res) => {
  try {
    // Mock sector performance data
    const sectors = [
      { name: 'Technology', change: 2.5, changePercent: 8.2, weight: 28.5 },
      { name: 'Banking', change: 1.8, changePercent: 6.1, weight: 22.3 },
      { name: 'Pharma', change: -0.5, changePercent: -1.2, weight: 8.7 },
      { name: 'FMCG', change: 1.2, changePercent: 4.5, weight: 12.1 },
      { name: 'Auto', change: 3.1, changePercent: 9.8, weight: 15.6 },
      { name: 'Energy', change: -1.8, changePercent: -4.2, weight: 6.8 },
      { name: 'Metal', change: 2.2, changePercent: 7.5, weight: 5.9 }
    ];

    res.json({
      success: true,
      sectors,
      lastUpdated: new Date()
    });
  } catch (error) {
    console.error('Error fetching sector performance:', error);
    res.status(500).json({ error: 'Failed to fetch sector performance' });
  }
};
