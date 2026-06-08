const MutualFund = require('../models/MutualFund');
const Fund = require('../models/Fund');

class DataController {
  constructor() {
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes cache
    this.rateLimitTracker = new Map();
  }

  // Advanced caching with rate limit awareness
  async getCachedData(key, fetchFunction, req) {
    const clientId = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    
    // Check rate limit per client
    if (!this.rateLimitTracker.has(clientId)) {
      this.rateLimitTracker.set(clientId, { count: 0, resetTime: now + 60000 });
    }
    
    const clientLimit = this.rateLimitTracker.get(clientId);
    if (now > clientLimit.resetTime) {
      clientLimit.count = 0;
      clientLimit.resetTime = now + 60000;
    }
    
    clientLimit.count++;
    
    // Return cached data if available and fresh
    if (this.cache.has(key)) {
      const cached = this.cache.get(key);
      if (now - cached.timestamp < this.cacheTimeout) {
        console.log(`📦 Serving cached data for ${key}`);
        return cached.data;
      }
    }
    
    // Fetch fresh data if rate limit allows
    if (clientLimit.count < 100) { // 100 requests per minute per client
      console.log(`🔄 Fetching fresh data for ${key} (request ${clientLimit.count}/100)`);
      const data = await fetchFunction();
      this.cache.set(key, { data, timestamp: now });
      return data;
    } else {
      console.log(`⚠️ Rate limit reached for client ${clientId}, serving stale data`);
      // Return stale data if available
      if (this.cache.has(key)) {
        return this.cache.get(key).data;
      }
      // Return empty data if no cache
      return { funds: [], pagination: { currentPage: 1, totalPages: 0, totalFunds: 0 } };
    }
  }

  // Enhanced mutual funds with better error handling
  async getMutualFunds(req, res) {
    try {
      const { page = 1, limit = 20, category, riskLevel, fundHouse, search } = req.query;
      
      const cacheKey = `mutual-funds-${page}-${limit}-${category || 'all'}-${riskLevel || 'all'}-${fundHouse || 'all'}-${search || 'all'}`;
      
      const data = await this.getCachedData(cacheKey, async () => {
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
          query.$or = [
            { name: { $regex: search, $options: 'i' } },
            { fundHouse: { $regex: search, $options: 'i' } },
            { category: { $regex: search, $options: 'i' } }
          ];
        }
        
        // Execute query with pagination
        const skip = (page - 1) * limit;
        const [funds, total] = await Promise.all([
          MutualFund.find(query)
            .sort({ 'returns.1y': -1 })
            .skip(skip)
            .limit(parseInt(limit))
            .lean(),
          MutualFund.countDocuments(query)
        ]);
        
        return {
          success: true,
          funds,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / limit),
            totalFunds: total,
            hasNext: page * limit < total,
            hasPrev: page > 1
          },
          lastUpdated: new Date()
        };
      }, req);
      
      res.json(data);
    } catch (error) {
      console.error('Error fetching mutual funds:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch mutual funds',
        funds: [],
        pagination: { currentPage: 1, totalPages: 0, totalFunds: 0 }
      });
    }
  }

  // Enhanced categories with caching
  async getCategories(req, res) {
    try {
      const data = await this.getCachedData('categories', async () => {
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
      }, req);
      
      res.json(data);
    } catch (error) {
      console.error('Error fetching categories:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch categories',
        categories: []
      });
    }
  }

  // Enhanced fund houses with caching
  async getFundHouses(req, res) {
    try {
      const data = await this.getCachedData('fund-houses', async () => {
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
      }, req);
      
      res.json(data);
    } catch (error) {
      console.error('Error fetching fund houses:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch fund houses',
        fundHouses: []
      });
    }
  }

  // Enhanced top performers with caching
  async getTopPerformers(req, res) {
    try {
      const { limit = 5, period = '1y' } = req.query;
      const cacheKey = `top-performers-${limit}-${period}`;
      
      const data = await this.getCachedData(cacheKey, async () => {
        const sortField = `returns.${period}`;
        const funds = await MutualFund.find({ isActive: true })
          .sort({ [sortField]: -1 })
          .limit(parseInt(limit))
          .lean();
        
        return {
          success: true,
          funds,
          period,
          lastUpdated: new Date()
        };
      }, req);
      
      res.json(data);
    } catch (error) {
      console.error('Error fetching top performers:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch top performers',
        funds: []
      });
    }
  }

  // Enhanced market stats with caching
  async getMarketStats(req, res) {
    try {
      const data = await this.getCachedData('market-stats', async () => {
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
      }, req);
      
      res.json(data);
    } catch (error) {
      console.error('Error fetching market stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch market stats',
        stats: {
          totalFunds: 0,
          totalAUM: 0,
          avgReturns: { avgReturn1y: 0, avgReturn3y: 0, avgReturn5y: 0 },
          categoryBreakdown: [],
          riskBreakdown: []
        }
      });
    }
  }

  // Clear cache manually if needed
  clearCache(key = null) {
    if (key) {
      this.cache.delete(key);
      console.log(`🧹 Cleared cache for ${key}`);
    } else {
      this.cache.clear();
      console.log('🧹 Cleared all cache');
    }
  }

  // Get cache statistics
  getCacheStats() {
    return {
      cacheSize: this.cache.size,
      rateLimitClients: this.rateLimitTracker.size,
      cachedKeys: Array.from(this.cache.keys())
    };
  }
}

module.exports = new DataController();
