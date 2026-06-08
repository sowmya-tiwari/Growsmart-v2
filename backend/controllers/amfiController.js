const amfiService = require('../services/amfiService');

// Get all AMFI funds
const getAMFIFunds = async (req, res) => {
  try {
    console.log('🔄 Fetching AMFI funds...');
    
    const { page = 1, limit = 100, category, fundHouse } = req.query;
    
    let funds = await amfiService.getAllFunds();
    
    // Apply filters
    if (category) {
      funds = funds.filter(fund => 
        fund.category.toLowerCase() === category.toLowerCase()
      );
    }
    
    if (fundHouse) {
      funds = funds.filter(fund => 
        fund.fundHouse.toLowerCase().includes(fundHouse.toLowerCase())
      );
    }
    
    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedFunds = funds.slice(startIndex, endIndex);
    
    res.json({
      success: true,
      funds: paginatedFunds,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(funds.length / limit),
        totalFunds: funds.length,
        hasNextPage: endIndex < funds.length,
        hasPrevPage: page > 1
      },
      filters: {
        category,
        fundHouse
      },
      lastUpdated: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('❌ Error in getAMFIFunds:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch AMFI funds',
      message: error.message
    });
  }
};

// Get AMFI fund by code
const getAMFIFundByCode = async (req, res) => {
  try {
    const { code } = req.params;
    
    if (!code) {
      return res.status(400).json({
        success: false,
        error: 'Fund code is required'
      });
    }
    
    console.log(`🔍 Fetching AMFI fund: ${code}`);
    
    const fund = await amfiService.getFundByCode(code);
    
    if (!fund) {
      return res.status(404).json({
        success: false,
        error: 'Fund not found'
      });
    }
    
    res.json({
      success: true,
      fund,
      lastUpdated: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('❌ Error in getAMFIFundByCode:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch AMFI fund',
      message: error.message
    });
  }
};

// Get AMFI statistics
const getAMFIStats = async (req, res) => {
  try {
    console.log('📊 Fetching AMFI statistics...');
    
    const stats = await amfiService.getAMFIStats();
    
    if (!stats) {
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch AMFI statistics'
      });
    }
    
    res.json({
      success: true,
      stats,
      lastUpdated: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('❌ Error in getAMFIStats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch AMFI statistics',
      message: error.message
    });
  }
};

// Get AMFI categories
const getAMFICategories = async (req, res) => {
  try {
    console.log('📂 Fetching AMFI categories...');
    
    const funds = await amfiService.getAllFunds();
    const categories = {};
    
    funds.forEach(fund => {
      if (!categories[fund.category]) {
        categories[fund.category] = {
          name: fund.category,
          count: 0,
          avgNAV: 0,
          totalAUM: 0,
          funds: []
        };
      }
      
      categories[fund.category].count++;
      categories[fund.category].funds.push({
        _id: fund._id,
        name: fund.name,
        nav: fund.nav,
        fundHouse: fund.fundHouse
      });
    });
    
    // Calculate averages
    Object.keys(categories).forEach(category => {
      const categoryData = categories[category];
      const totalNAV = categoryData.funds.reduce((sum, fund) => sum + (fund.nav || 0), 0);
      categoryData.avgNAV = totalNAV / categoryData.count;
    });
    
    // Sort categories alphabetically by name
    const sortedCategories = Object.values(categories).sort((a, b) => {
      const nameA = a.name.toLowerCase();
      const nameB = b.name.toLowerCase();
      if (nameA < nameB) return -1;
      if (nameA > nameB) return 1;
      return 0;
    });
    
    res.json({
      success: true,
      categories: sortedCategories,
      totalCategories: Object.keys(categories).length,
      lastUpdated: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('❌ Error in getAMFICategories:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch AMFI categories',
      message: error.message
    });
  }
};

// Get AMFI fund houses
const getAMFIFundHouses = async (req, res) => {
  try {
    console.log('🏢 Fetching AMFI fund houses...');
    
    const funds = await amfiService.getAllFunds();
    const fundHouses = {};
    
    funds.forEach(fund => {
      if (!fundHouses[fund.fundHouse]) {
        fundHouses[fund.fundHouse] = {
          name: fund.fundHouse,
          count: 0,
          categories: {},
          totalAUM: 0,
          funds: []
        };
      }
      
      fundHouses[fund.fundHouse].count++;
      fundHouses[fund.fundHouse].categories[fund.category] = 
        (fundHouses[fund.fundHouse].categories[fund.category] || 0) + 1;
      fundHouses[fund.fundHouse].funds.push({
        _id: fund._id,
        name: fund.name,
        category: fund.category,
        nav: fund.nav
      });
    });
    
    // Sort fund houses alphabetically by name
    const sortedFundHouses = Object.values(fundHouses).sort((a, b) => {
      const nameA = a.name.toLowerCase();
      const nameB = b.name.toLowerCase();
      if (nameA < nameB) return -1;
      if (nameA > nameB) return 1;
      return 0;
    });
    
    res.json({
      success: true,
      fundHouses: sortedFundHouses,
      totalFundHouses: Object.keys(fundHouses).length,
      lastUpdated: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('❌ Error in getAMFIFundHouses:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch AMFI fund houses',
      message: error.message
    });
  }
};

// Search AMFI funds
const searchAMFIFunds = async (req, res) => {
  try {
    const { q, category, fundHouse, page = 1, limit = 20 } = req.query;
    
    if (!q) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required'
      });
    }
    
    console.log(`🔍 Searching AMFI funds: ${q}`);
    
    let funds = await amfiService.getAllFunds();
    
    // Apply search filter
    const searchQuery = q.toLowerCase();
    funds = funds.filter(fund => 
      fund.name.toLowerCase().includes(searchQuery) ||
      fund.fundHouse.toLowerCase().includes(searchQuery) ||
      fund.category.toLowerCase().includes(searchQuery) ||
      fund._id.includes(searchQuery)
    );
    
    // Apply additional filters
    if (category) {
      funds = funds.filter(fund => 
        fund.category.toLowerCase() === category.toLowerCase()
      );
    }
    
    if (fundHouse) {
      funds = funds.filter(fund => 
        fund.fundHouse.toLowerCase().includes(fundHouse.toLowerCase())
      );
    }
    
    // Sort by relevance (name match first)
    funds.sort((a, b) => {
      const aNameMatch = a.name.toLowerCase().indexOf(searchQuery);
      const bNameMatch = b.name.toLowerCase().indexOf(searchQuery);
      
      if (aNameMatch === 0 && bNameMatch !== 0) return -1;
      if (bNameMatch === 0 && aNameMatch !== 0) return 1;
      return aNameMatch - bNameMatch;
    });
    
    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedFunds = funds.slice(startIndex, endIndex);
    
    res.json({
      success: true,
      funds: paginatedFunds,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(funds.length / limit),
        totalFunds: funds.length,
        hasNextPage: endIndex < funds.length,
        hasPrevPage: page > 1
      },
      searchQuery: q,
      filters: {
        category,
        fundHouse
      },
      lastUpdated: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('❌ Error in searchAMFIFunds:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search AMFI funds',
      message: error.message
    });
  }
};

module.exports = {
  getAMFIFunds,
  getAMFIFundByCode,
  getAMFIStats,
  getAMFICategories,
  getAMFIFundHouses,
  searchAMFIFunds
};
