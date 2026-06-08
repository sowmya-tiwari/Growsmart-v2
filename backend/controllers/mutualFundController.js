const MutualFund = require('../models/MutualFund');
const { spawn } = require('child_process');
const path = require('path');

// Get all funds with advanced filtering
exports.getAllFunds = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      category,
      categories, // Multiple categories
      riskLevel,
      fundHouse,
      fundType,
      sortBy = 'returns.1y',
      sortOrder = 'desc',
      search,
      minReturn,
      maxReturn,
      minNav,
      maxNav,
      minAUM,
      maxAUM,
      taxBenefit,
      rating
    } = req.query;

    // Build query
    let query = { isActive: true };

    // Category filtering (single or multiple)
    if (category) {
      query.category = category;
    } else if (categories) {
      const categoryArray = Array.isArray(categories) ? categories : categories.split(',');
      query.category = { $in: categoryArray };
    }

    // Risk level filtering
    if (riskLevel) {
      query.riskLevel = riskLevel;
    }

    // Fund house filtering
    if (fundHouse) {
      query.fundHouse = new RegExp(fundHouse, 'i');
    }

    // Fund type filtering
    if (fundType) {
      query.fundType = fundType;
    }

    // Search functionality
    if (search) {
      query.$or = [
        { name: new RegExp(search, 'i') },
        { fundHouse: new RegExp(search, 'i') },
        { category: new RegExp(search, 'i') },
        { tags: new RegExp(search, 'i') }
      ];
    }

    // Return filtering
    if (minReturn !== undefined || maxReturn !== undefined) {
      query['returns.1y'] = {};
      if (minReturn !== undefined) query['returns.1y'].$gte = parseFloat(minReturn);
      if (maxReturn !== undefined) query['returns.1y'].$lte = parseFloat(maxReturn);
    }

    // NAV filtering
    if (minNav !== undefined || maxNav !== undefined) {
      query.nav = {};
      if (minNav !== undefined) query.nav.$gte = parseFloat(minNav);
      if (maxNav !== undefined) query.nav.$lte = parseFloat(maxNav);
    }

    // AUM filtering
    if (minAUM !== undefined || maxAUM !== undefined) {
      query.aum = {};
      if (minAUM !== undefined) query.aum.$gte = parseFloat(minAUM);
      if (maxAUM !== undefined) query.aum.$lte = parseFloat(maxAUM);
    }

    // Tax benefit filtering
    if (taxBenefit !== undefined) {
      query.taxBenefit = taxBenefit === 'true';
    }

    // Rating filtering
    if (rating) {
      query.rating = parseInt(rating);
    }

    // Sorting configuration
    const sortConfig = {};
    const sortField = sortBy || 'returns.1y';
    const sortDirection = sortOrder === 'asc' ? 1 : -1;
    
    // Handle nested fields in sorting
    if (sortField.includes('.')) {
      sortConfig[sortField] = sortDirection;
    } else {
      sortConfig[sortField] = sortDirection;
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Execute query with pagination
    const [funds, total] = await Promise.all([
      MutualFund.find(query)
        .sort(sortConfig)
        .skip(skip)
        .limit(parseInt(limit))
        .select('-__v -createdAt -updatedAt'),
      MutualFund.countDocuments(query)
    ]);

    // Get categories summary
    const categoriesSummary = await MutualFund.getCategoriesSummary();

    res.json({
      success: true,
      funds: funds.map(fund => fund.toAPIResponse()),
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        totalFunds: total,
        hasNext: skip + parseInt(limit) < total,
        hasPrev: parseInt(page) > 1,
        limit: parseInt(limit)
      },
      filters: {
        category,
        categories,
        riskLevel,
        fundHouse,
        fundType,
        sortBy,
        sortOrder,
        search,
        minReturn,
        maxReturn,
        minNav,
        maxNav,
        minAUM,
        maxAUM,
        taxBenefit,
        rating
      },
      categoriesSummary,
      lastUpdated: new Date().toISOString()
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

// Get fund by ID
exports.getFundById = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid fund ID format'
      });
    }

    const fund = await MutualFund.findOne({ _id: id, isActive: true });

    if (!fund) {
      return res.status(404).json({
        success: false,
        error: 'Fund not found'
      });
    }

    res.json({
      success: true,
      fund: fund.toAPIResponse()
    });

  } catch (error) {
    console.error('Error fetching fund by ID:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch fund',
      message: error.message
    });
  }
};

// Get available categories
exports.getCategories = async (req, res) => {
  try {
    const categories = await MutualFund.distinct('category', { isActive: true });
    
    res.json({
      success: true,
      categories: categories.sort(),
      count: categories.length
    });

  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch categories',
      message: error.message
    });
  }
};

// Get categories summary with counts and averages
exports.getCategoriesSummary = async (req, res) => {
  try {
    const summary = await MutualFund.getCategoriesSummary();

    res.json({
      success: true,
      summary,
      totalCategories: summary.length
    });

  } catch (error) {
    console.error('Error fetching categories summary:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch categories summary',
      message: error.message
    });
  }
};

// Get top performing funds
exports.getTopPerformers = async (req, res) => {
  try {
    const { category, limit = 10, period = '1y' } = req.query;

    const sortField = `returns.${period}`;
    const sortConfig = {};
    sortConfig[sortField] = -1;

    let query = { isActive: true };
    if (category) {
      query.category = category;
    }

    const funds = await MutualFund.find(query)
      .sort(sortConfig)
      .limit(parseInt(limit))
      .select('name category nav returns fundHouse riskLevel lastUpdated aum');

    res.json({
      success: true,
      funds: funds.map(fund => fund.toAPIResponse()),
      period,
      category: category || 'All',
      count: funds.length
    });

  } catch (error) {
    console.error('Error fetching top performers:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch top performers',
      message: error.message
    });
  }
};

// Search funds
exports.searchFunds = async (req, res) => {
  try {
    const { q: query, limit = 20 } = req.query;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required'
      });
    }

    const funds = await MutualFund.searchFunds(query, parseInt(limit));

    res.json({
      success: true,
      funds: funds.map(fund => fund.toAPIResponse()),
      query,
      count: funds.length
    });

  } catch (error) {
    console.error('Error searching funds:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search funds',
      message: error.message
    });
  }
};

// Get fund houses
exports.getFundHouses = async (req, res) => {
  try {
    const fundHouses = await MutualFund.distinct('fundHouse', { 
      isActive: true, 
      fundHouse: { $ne: null, $ne: '' } 
    });

    res.json({
      success: true,
      fundHouses: fundHouses.sort(),
      count: fundHouses.length
    });

  } catch (error) {
    console.error('Error fetching fund houses:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch fund houses',
      message: error.message
    });
  }
};

// Scrape and update funds from external sources
exports.scrapeAndUpdateFunds = async (req, res) => {
  try {
    console.log(' Starting fund scraping process...');

    // Run Python scraper
    const scraperPath = path.join(__dirname, '../scraper/moneycontrol_scraper.py');
  
    // Use the specific Moneycontrol URL provided by the user
    const moneycontrolUrl = "https://www.moneycontrol.com/mutual-funds/find-fund/returns?&amc=IIFLMF,AMF,BIRMUTF,AS,AOMF,AP,GS,AXMF,BFMF,ANZGRMUTF,BAXMF,BOBMUF,CANMUTF,CMF,CHMF,DSIF,DSPMLMF,IFS,EDELWMF,TEMMUFT,INDIABMF,HDFCMUTF,HMF,HSBCMUTF,PRUICM,ILFSMF,LIMF,PS,ITIMF,JBMF,JMMTFN,KMFLAMC,LICAMCL,LS,MAHMF,MIRAEMF,MOMF,PEERMF,RELCAPM,NJMF,OBMF,PMF,PPFMF,QS,ESCOMUF,QMF,SAMCOMF,SBIMUTF,SHMF,SUNMUTF,TATMUTF,TAUMUTF,TWCMF,TS,TMF,UMF,UKBCMF,UTIMUTFD,YESMF,ZMF&invtype=Equity&category=Multi%20Cap%20Fund,Large%20Cap%20Fund,Large%20%26%20Mid%20Cap%20Fund,Mid%20Cap%20Fund,Small%20Cap%20Fund,ELSS,Dividend%20Yield%20Fund,Sectoral%2FThematic,Contra%20Fund,Focused%20Fund,Value%20Fund,Flexi%20Cap%20Fund&rank=1,2&MATURITY_TYPE=OPEN%20ENDED&SHOWAUM=Y&ASSETSIZE=100";
  
    const pythonProcess = spawn('python', [scraperPath, moneycontrolUrl], {
      cwd: path.join(__dirname, '../scraper'),
      stdio: 'pipe'
    });

    let data = '';
    let errorOutput = '';

    pythonProcess.stdout.on('data', (chunk) => {
      data += chunk.toString();
    });

    pythonProcess.stderr.on('data', (chunk) => {
      errorOutput += chunk.toString();
    });

    return new Promise((resolve, reject) => {
      pythonProcess.on('close', async (code) => {
        if (code !== 0) {
          console.error('Scraper error:', errorOutput);
          return resolve(res.status(500).json({
            success: false,
            error: 'Failed to scrape funds',
            message: errorOutput
          }));
        }

        try {
          // Parse scraped data
          const scrapedFunds = JSON.parse(data);
          console.log(`📊 Scraped ${scrapedFunds.length} funds`);

          // Update database with scraped data
          let updatedCount = 0;
          let newCount = 0;

          for (const fundData of scrapedFunds) {
            try {
              // Check if fund exists by name
              const existingFund = await MutualFund.findOne({ 
                name: new RegExp(`^${fundData.name}$`, 'i'),
                isActive: true 
              });

              if (existingFund) {
                // Update existing fund
                await MutualFund.updateOne(
                  { _id: existingFund._id },
                  { 
                    $set: {
                      nav: fundData.nav,
                      returns: fundData.returns,
                      lastUpdated: new Date(),
                      source: fundData.source
                    }
                  }
                );
                updatedCount++;
              } else {
                // Create new fund
                const newFund = new MutualFund({
                  name: fundData.name,
                  category: fundData.category,
                  rawCategory: fundData.raw_category,
                  nav: fundData.nav,
                  returns: fundData.returns,
                  source: fundData.source,
                  lastUpdated: new Date(fundData.lastUpdated),
                  fundType: fundData.category === 'Debt' ? 'Debt' : 'Equity',
                  taxBenefit: fundData.category === 'ELSS'
                });

                await newFund.save();
                newCount++;
              }
            } catch (error) {
              console.error(`Error processing fund ${fundData.name}:`, error);
            }
          }

          console.log(`✅ Updated ${updatedCount} funds, added ${newCount} new funds`);

          res.json({
            success: true,
            message: 'Successfully scraped and updated funds',
            stats: {
              totalScraped: scrapedFunds.length,
              updated: updatedCount,
              new: newCount,
              timestamp: new Date().toISOString()
            }
          });

        } catch (parseError) {
          console.error('Error parsing scraped data:', parseError);
          res.status(500).json({
            success: false,
            error: 'Failed to parse scraped data',
            message: parseError.message
          });
        }
      });

      pythonProcess.on('error', (error) => {
        console.error('Python process error:', error);
        reject(error);
      });
    });

  } catch (error) {
    console.error('Error in scrapeAndUpdateFunds:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to scrape and update funds',
      message: error.message
    });
  }
};

// Get market statistics
exports.getMarketStats = async (req, res) => {
  try {
    const stats = await Promise.all([
      MutualFund.countDocuments({ isActive: true }),
      MutualFund.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: null, avgReturn1y: { $avg: '$returns.1y' }, totalAUM: { $sum: '$aum' } } }
      ]),
      MutualFund.distinct('category', { isActive: true }),
      MutualFund.distinct('fundHouse', { isActive: true, fundHouse: { $ne: null, $ne: '' } })
    ]);

    const [totalFunds, marketData, categories, fundHouses] = stats;
    const marketStats = marketData[0] || { avgReturn1y: 0, totalAUM: 0 };

    res.json({
      success: true,
      stats: {
        totalFunds,
        totalCategories: categories.length,
        totalFundHouses: fundHouses.length,
        avgReturn1y: marketStats.avgReturn1y || 0,
        totalAUM: marketStats.totalAUM || 0,
        categories: categories.sort(),
        fundHouses: fundHouses.sort()
      },
      lastUpdated: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error fetching market stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch market statistics',
      message: error.message
    });
  }
};

// Load sample data (for development/testing)
exports.loadSampleData = async (req, res) => {
  try {
    const sampleFunds = [
      {
        name: "SBI Bluechip Fund",
        fundHouse: "SBI Mutual Fund",
        category: "Large Cap",
        rawCategory: "Large Cap",
        nav: 65.23,
        previousNav: 64.85,
        returns: { "1y": 12.5, "3y": 35.2, "5y": 48.7 },
        aum: 25678.45,
        expenseRatio: 1.23,
        fundCode: "118931",
        isin: "INF174K01025",
        marketCap: "Large Cap",
        fundType: "Equity",
        taxBenefit: false,
        minInvestment: 500,
        fundManager: "R. Sankaranarayanan",
        benchmark: "NIFTY 50 TRI",
        rating: 4,
        description: "An open-ended equity scheme investing in large cap stocks",
        objective: "To provide investors with opportunities for long-term capital appreciation"
      },
      {
        name: "HDFC Mid-Cap Opportunities",
        fundHouse: "HDFC Mutual Fund",
        category: "Mid Cap",
        rawCategory: "Mid Cap",
        nav: 142.56,
        previousNav: 140.23,
        returns: { "1y": 18.3, "3y": 42.1, "5y": 61.2 },
        aum: 18456.78,
        expenseRatio: 1.45,
        fundCode: "102426",
        isin: "INF273K01234",
        marketCap: "Mid Cap",
        fundType: "Equity",
        taxBenefit: false,
        minInvestment: 500,
        fundManager: "Prashant Jain",
        benchmark: "NIFTY Midcap 150 TRI",
        rating: 5,
        description: "An open-ended equity scheme investing in mid cap stocks",
        objective: "To generate long-term capital appreciation from a portfolio of mid-cap stocks"
      },
      {
        name: "Axis Small Cap Fund",
        fundHouse: "Axis Mutual Fund",
        category: "Small Cap",
        rawCategory: "Small Cap",
        nav: 89.34,
        previousNav: 87.12,
        returns: { "1y": 22.7, "3y": 58.9, "5y": 73.4 },
        aum: 9876.54,
        expenseRatio: 1.67,
        fundCode: "120653",
        isin: "INF846K01678",
        marketCap: "Small Cap",
        fundType: "Equity",
        taxBenefit: false,
        minInvestment: 500,
        fundManager: "Jinesh Gopani",
        benchmark: "NIFTY Smallcap 250 TRI",
        rating: 4,
        description: "An open-ended equity scheme investing in small cap stocks",
        objective: "To generate long-term capital appreciation from a portfolio of small-cap stocks"
      },
      {
        name: "ICICI Prudential Multicap Fund",
        fundHouse: "ICICI Prudential Mutual Fund",
        category: "Multi Cap",
        rawCategory: "Multi Cap",
        nav: 156.78,
        previousNav: 154.32,
        returns: { "1y": 15.8, "3y": 38.5, "5y": 56.3 },
        aum: 22345.67,
        expenseRatio: 1.34,
        fundCode: "103718",
        isin: "INF090K01123",
        marketCap: "Multi Cap",
        fundType: "Equity",
        taxBenefit: false,
        minInvestment: 500,
        fundManager: "Sankaran Naren",
        benchmark: "NIFTY 500 TRI",
        rating: 4,
        description: "An open-ended equity scheme investing across market capitalizations",
        objective: "To generate capital appreciation and provide income distribution"
      },
      {
        name: "Reliance Flexi Cap Fund",
        fundHouse: "Reliance Mutual Fund",
        category: "Flexi Cap",
        rawCategory: "Flexi Cap",
        nav: 98.45,
        previousNav: 96.78,
        returns: { "1y": 19.2, "3y": 45.7, "5y": 62.8 },
        aum: 14567.89,
        expenseRatio: 1.56,
        fundCode: "105924",
        isin: "INF205K01345",
        marketCap: "Flexi Cap",
        fundType: "Equity",
        taxBenefit: false,
        minInvestment: 500,
        fundManager: "Madhusudan Kela",
        benchmark: "NIFTY 50 TRI",
        rating: 4,
        description: "An open-ended equity scheme with flexible market cap allocation",
        objective: "To provide long-term capital appreciation with flexible allocation"
      },
      {
        name: "ELSS Tax Saver Fund",
        fundHouse: "Axis Mutual Fund",
        category: "ELSS",
        rawCategory: "ELSS",
        nav: 67.89,
        previousNav: 66.45,
        returns: { "1y": 16.4, "3y": 40.3, "5y": 59.1 },
        aum: 12345.67,
        expenseRatio: 2.34,
        fundCode: "118932",
        isin: "INF846K01789",
        marketCap: "Multi Cap",
        fundType: "Equity",
        taxBenefit: true,
        minInvestment: 500,
        fundManager: "Ritesh Nambiar",
        benchmark: "NIFTY 50 TRI",
        rating: 4,
        description: "Equity Linked Savings Scheme with tax benefits under Section 80C",
        objective: "To generate long-term capital appreciation with tax saving benefits"
      },
      {
        name: "TATA Digital India Fund",
        fundHouse: "TATA Mutual Fund",
        category: "Sectoral/Thematic",
        rawCategory: "Technology",
        nav: 112.34,
        previousNav: 109.87,
        returns: { "1y": 28.9, "3y": 52.4, "5y": 78.6 },
        aum: 8765.43,
        expenseRatio: 1.78,
        fundCode: "119631",
        isin: "INF274K01890",
        marketCap: "Multi Cap",
        fundType: "Equity",
        taxBenefit: false,
        minInvestment: 500,
        fundManager: "Pratik Oswal",
        benchmark: "NIFTY IT TRI",
        rating: 5,
        description: "Thematic fund investing in digital technology companies",
        objective: "To provide long-term capital appreciation by investing in digital technology companies"
      }
    ];

    let loadedCount = 0;
    
    for (const fundData of sampleFunds) {
      try {
        const existingFund = await MutualFund.findOne({ 
          name: new RegExp(`^${fundData.name}$`, 'i') 
        });

        if (!existingFund) {
          const newFund = new MutualFund({
            ...fundData,
            lastUpdated: new Date(),
            source: 'Sample'
          });

          await newFund.save();
          loadedCount++;
        }
      } catch (error) {
        console.error(`Error loading sample fund ${fundData.name}:`, error);
      }
    }

    res.json({
      success: true,
      message: `Successfully loaded ${loadedCount} sample funds`,
      loadedCount,
      totalSampleFunds: sampleFunds.length
    });

  } catch (error) {
    console.error('Error loading sample data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load sample data',
      message: error.message
    });
  }
};
