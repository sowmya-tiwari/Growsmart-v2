const MutualFund = require('../models/MutualFund');
const mongoose = require('mongoose');
const axios = require('axios');

// Simple caching without rate limiting
const cache = new Map();
const cacheTimeout = 5 * 60 * 1000; // 5 minutes cache

async function getCachedData(key, fetchFunction) {
  const now = Date.now();
  
  // Return cached data if available and fresh
  if (cache.has(key)) {
    const cached = cache.get(key);
    if (now - cached.timestamp < cacheTimeout) {
      console.log(`📦 Serving cached data for ${key}`);
      return cached.data;
    }
  }
  
  // Fetch fresh data
  console.log(`Fetching fresh data for ${key}`);
  const data = await fetchFunction();
  cache.set(key, { data, timestamp: now });
  return data;
}

// Enhance funds with REAL historical returns from mfapi.in
async function enhanceWithRealReturns(funds) {
  if (!funds || !funds.length) return funds;
  
  return Promise.all(funds.map(async (fund) => {
    try {
      if (!fund.fundCode) return fund;
      
      // If the returns are missing or exactly the static defaults, fetch real data.
      const needsUpdate = !fund.rollingReturns || !fund.rollingReturns['1m'] || 
                          fund.rollingReturns['1m'] === 0 || 
                          (fund.returns && fund.returns['1y'] === 12.5);
      
      if (needsUpdate) {
        // Fetch raw data with a short timeout to prevent hanging the API
        const res = await axios.get(`https://api.mfapi.in/mf/${fund.fundCode}`, { timeout: 3000 });
        const history = res?.data?.data;
        if (!history || history.length === 0) return fund;
        
        const currentNav = parseFloat(history[0].nav);
        
        const parseDate = (dString) => {
          const [d,m,y] = dString.split('-');
          return new Date(`${y}-${m}-${d}`).getTime();
        };
        const nowTime = parseDate(history[0].date);
        
        const getNavAgo = (daysAgo) => {
          const targetTime = nowTime - (daysAgo * 24 * 60 * 60 * 1000);
          let closest = history[history.length - 1];
          let minDiff = Infinity;
          for (let row of history) {
            const t = parseDate(row.date);
            const diff = Math.abs(t - targetTime);
            if (diff < minDiff) { 
              minDiff = diff; 
              closest = row; 
            }
          }
          // Accept if closest date is within 14 days of target
          if (minDiff < 14 * 24 * 60 * 60 * 1000) return parseFloat(closest.nav);
          return null;
        };
        
        const calcReturn = (pastNav) => pastNav ? parseFloat((((currentNav - pastNav) / pastNav) * 100).toFixed(2)) : null;
        
        const realReturns = {
           '1m': calcReturn(getNavAgo(30)) || 0,
           '3m': calcReturn(getNavAgo(90)) || 0,
           '6m': calcReturn(getNavAgo(180)) || 0,
           '1y': calcReturn(getNavAgo(365)) || (fund.returns ? fund.returns['1y'] : 0),
           '3y': calcReturn(getNavAgo(1095)) || (fund.returns ? fund.returns['3y'] : 0),
           '5y': calcReturn(getNavAgo(1825)) || (fund.returns ? fund.returns['5y'] : 0)
        };
        
        // Asynchronously update MongoDB to cache the computed real returns
        MutualFund.findByIdAndUpdate(fund._id, {
          'returns.1y': realReturns['1y'],
          'returns.3y': realReturns['3y'],
          'returns.5y': realReturns['5y'],
          'rollingReturns.1m': realReturns['1m'],
          'rollingReturns.3m': realReturns['3m'],
          'rollingReturns.6m': realReturns['6m'],
          'nav': currentNav
        }).catch(e => console.error('Failed caching real returns:', e.message));
        
        // Return fully populated fund
        return {
          ...fund,
          returns: {
            ...fund.returns,
            '1y': realReturns['1y'],
            '3y': realReturns['3y'],
            '5y': realReturns['5y']
          },
          rollingReturns: {
            '1m': realReturns['1m'],
            '3m': realReturns['3m'],
            '6m': realReturns['6m']
          },
          nav: currentNav
        };
      }
      return fund;
    } catch(err) {
      console.error(`Error enhancing fund ${fund.fundCode}:`, err.message);
      return fund;
    }
  }));
}

// Simple mutual funds endpoint
async function getMutualFunds(req, res) {
  try {
    const { page = 1, limit = 20, category, riskLevel, fundHouse, search } = req.query;
    
    const cacheKey = `mutual-funds-${page}-${limit}-${category || 'all'}-${riskLevel || 'all'}-${fundHouse || 'all'}-${search || 'all'}`;
    
    const data = await getCachedData(cacheKey, async () => {
      try {
        // Set a longer timeout for MongoDB operations
        const originalTimeout = mongoose.connection.readyState;
        
        // Build query
        const query = { isActive: true };
        
        if (category && category !== 'all') {
          query.category = category;
        }
        
        if (riskLevel && riskLevel !== 'all') {
          query.riskLevel = riskLevel;
        }
        
        if (fundHouse && fundHouse !== 'all') {
          query.fundHouse = fundHouse;
        }
        
        if (search) {
          query.$text = { $search: search };
        }
        
        // Use lean() for faster queries and set explicit timeout
        const funds = await MutualFund.find(query)
          .select('name category fundHouse nav returns aum expenseRatio riskLevel fundType taxBenefit sharpeRatio sortinoRatio alpha beta standardDeviation maxDrawdown upsideCapture downsideCapture lastUpdated')
          .sort({ name: 1 }) // Sort by name for consistent results
          .limit(parseInt(limit))
          .lean()
          .maxTime(5000) // 5 second timeout
          .exec();
        
        console.log(`📊 Found ${funds.length} funds in database`);
        
        const total = await MutualFund.countDocuments(query).maxTime(3000).exec();
        console.log(`📈 Total funds in database: ${total}`);
        
        return {
          success: true,
          funds: funds || [],
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / parseInt(limit)),
            totalFunds: total,
            hasNext: parseInt(page) < Math.ceil(total / parseInt(limit)),
            hasPrev: parseInt(page) > 1
          },
          lastUpdated: new Date()
        };
      } catch (error) {
        console.error('Database query error:', error);
        // Return empty data on error to prevent crashes
        return {
          success: true,
          funds: [],
          pagination: {
            currentPage: parseInt(page),
            totalPages: 0,
            totalFunds: 0,
            hasNext: false,
            hasPrev: false
          },
          lastUpdated: new Date()
        };
      }
    });
    
    res.json(data);
  } catch (error) {
    console.error('Error in getMutualFunds:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch mutual funds',
      funds: [],
      pagination: {
        currentPage: 1,
        totalPages: 0,
        totalFunds: 0,
        hasNext: false,
        hasPrev: false
      }
    });
  }
}

// Simple categories endpoint
async function getCategories(req, res) {
  try {
    const data = await getCachedData('categories', async () => {
      try {
        const categories = await MutualFund.distinct('category');
        const categoryStats = await Promise.all(
          categories.map(async (category) => {
            const count = await MutualFund.countDocuments({ category, isActive: true });
            const avgReturns = await MutualFund.aggregate([
              { $match: { category, isActive: true } },
              { $group: { _id: null, avgReturn: { $avg: '$returns.1y' } } }
            ]);
            
            return {
              name: category,
              count,
              avgReturns: avgReturns.length > 0 ? avgReturns[0].avgReturn : 0
            };
          })
        );
        
        return {
          success: true,
          categories: categoryStats,
          total: categories.length
        };
      } catch (dbError) {
        console.error('Database error in getCategories:', dbError);
        return { success: false, categories: [], total: 0 };
      }
    });
    
    res.json(data);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch categories',
      categories: [],
      total: 0
    });
  }
}

// Simple fund houses endpoint
async function getFundHouses(req, res) {
  try {
    const data = await getCachedData('fund-houses', async () => {
      try {
        const fundHouses = await MutualFund.distinct('fundHouse');
        const houseStats = await Promise.all(
          fundHouses.map(async (house) => {
            const count = await MutualFund.countDocuments({ fundHouse: house, isActive: true });
            const totalAUM = await MutualFund.aggregate([
              { $match: { fundHouse: house, isActive: true } },
              { $group: { _id: null, totalAUM: { $sum: '$aum' } } }
            ]);
            
            return {
              name: house,
              count,
              totalAUM: totalAUM.length > 0 ? totalAUM[0].totalAUM : 0
            };
          })
        );
        
        return {
          success: true,
          fundHouses: houseStats,
          total: fundHouses.length
        };
      } catch (dbError) {
        console.error('Database error in getFundHouses:', dbError);
        return { success: false, fundHouses: [], total: 0 };
      }
    });
    
    res.json(data);
  } catch (error) {
    console.error('Error fetching fund houses:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch fund houses',
      fundHouses: [],
      total: 0
    });
  }
}

// Simple top performers endpoint
async function getTopPerformers(req, res) {
  try {
    const { limit = 5, period = '1y' } = req.query;
    const cacheKey = `top-performers-${limit}-${period}`;
    
    const data = await getCachedData(cacheKey, async () => {
      try {
        const sortField = `returns.${period}`;
        const funds = await MutualFund.find({ isActive: true })
          .sort({ [sortField]: -1 })
          .limit(parseInt(limit))
          .lean();
        
        const enhancedFunds = await enhanceWithRealReturns(funds);
        
        return {
          success: true,
          funds: enhancedFunds,
          period,
          lastUpdated: new Date()
        };
      } catch (dbError) {
        console.error('Database error in getTopPerformers:', dbError);
        return { success: false, funds: [], period, lastUpdated: new Date() };
      }
    });
    
    res.json(data);
  } catch (error) {
    console.error('Error fetching top performers:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch top performers',
      funds: [],
      period: req.query.period || '1y',
      lastUpdated: new Date()
    });
  }
}

// Simple market stats endpoint
async function getMarketStats(req, res) {
  try {
    const data = await getCachedData('market-stats', async () => {
      try {
        const [
          totalFunds,
          totalAUM,
          avgReturns,
          categoryBreakdown,
          riskBreakdown
        ] = await Promise.all([
          MutualFund.countDocuments({ isActive: true }),
          MutualFund.aggregate([
            { $match: { isActive: true } },
            { $group: { _id: null, totalAUM: { $sum: '$aum' } } }
          ]),
          MutualFund.aggregate([
            { $match: { isActive: true } },
            { $group: { _id: null, avgReturn1y: { $avg: '$returns.1y' }, avgReturn3y: { $avg: '$returns.3y' }, avgReturn5y: { $avg: '$returns.5y' } } }
          ]),
          MutualFund.aggregate([
            { $match: { isActive: true } },
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
          ]),
          MutualFund.aggregate([
            { $match: { isActive: true } },
            { $group: { _id: '$riskLevel', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
          ])
        ]);
        
        return {
          success: true,
          stats: {
            totalFunds,
            totalAUM: totalAUM.length > 0 ? totalAUM[0].totalAUM : 0,
            avgReturns: avgReturns.length > 0 ? avgReturns[0] : { avgReturn1y: 0, avgReturn3y: 0, avgReturn5y: 0 },
            categoryBreakdown,
            riskBreakdown,
            lastUpdated: new Date()
          }
        };
      } catch (dbError) {
        console.error('Database error in getMarketStats:', dbError);
        return { success: false, stats: null };
      }
    });
    
    res.json(data);
  } catch (error) {
    console.error('Error fetching market stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch market stats',
      stats: null
    });
  }
}



// Clear cache manually if needed
function clearCache(key = null) {
  if (key) {
    cache.delete(key);
    console.log(`🧹 Cleared cache for ${key}`);
  } else {
    cache.clear();
    console.log('🧹 Cleared all cache');
  }
}

// Get cache statistics
function getCacheStats() {
  return {
    cacheSize: cache.size,
    cachedKeys: Array.from(cache.keys())
  };
}

// Simple test endpoint to verify database connection
async function testDatabase(req, res) {
  try {
    console.log('🔍 Testing database connection...');
    const count = await MutualFund.countDocuments();
    const sampleFund = await MutualFund.findOne().lean();
    
    console.log(`📊 Database contains ${count} funds`);
    console.log('📄 Sample fund:', sampleFund?.name);
    
    res.json({
      success: true,
      message: 'Database connection successful',
      totalFunds: count,
      sampleFund: sampleFund
    });
  } catch (error) {
    console.error('Database test failed:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}
async function compareFunds(req, res) {
  try {
    const { fundIds } = req.body;
    
    if (!fundIds || !Array.isArray(fundIds) || fundIds.length < 2) {
      return res.status(400).json({ error: 'Please provide at least 2 fund IDs to compare' });
    }

    if (fundIds.length > 5) {
      return res.status(400).json({ error: 'Cannot compare more than 5 funds at once' });
    }

    const funds = await MutualFund.find({ 
      _id: { $in: fundIds },
      isActive: true 
    });

    if (funds.length !== fundIds.length) {
      return res.status(404).json({ error: 'One or more funds not found' });
    }

    const enhancedFunds = await enhanceWithRealReturns(funds.map(f => f.toObject ? f.toObject() : f));

    // Calculate comparison metrics
    const comparison = enhancedFunds.map(fund => ({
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
      success: true,
      funds: comparison,
      comparisonDate: new Date()
    });
  } catch (error) {
    console.error('Error comparing funds:', error);
    res.status(500).json({ error: 'Failed to compare funds' });
  }
}

module.exports = {
  getMutualFunds,
  getCategories,
  getFundHouses,
  getTopPerformers,
  getMarketStats,
  compareFunds,
  testDatabase,
  clearCache,
  getCacheStats
};
