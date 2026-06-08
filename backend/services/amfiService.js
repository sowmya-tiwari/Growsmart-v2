const axios = require('axios');
const fs = require('fs');
const path = require('path');

class AMFIService {
  constructor() {
    this.baseURL = 'https://api.mfapi.in/mf/api';
    this.apiKey = process.env.AMFI_API_KEY;
    this.amfiNavURL = 'https://portal.amfiindia.com/spages/NAVAll.txt';
    this.cachedAmfiData = null;
    this.lastCacheTime = null;
    this.fetchPromise = null;
    this.cacheDuration = 1000 * 60 * 60 * 6; // 6 hours
  }

  // Fetch NAV data from AMFI portal
  async fetchAMFINavData() {
    try {
      console.log('🔄 Fetching NAV data from AMFI portal...');
      
      const response = await axios.get(this.amfiNavURL, {
        timeout: 30000, // 30 seconds timeout
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      if (response.status !== 200) {
        throw new Error(`HTTP ${response.status}: Failed to fetch AMFI data`);
      }

      const navData = response.data;
      console.log(`✅ Successfully fetched ${navData.length} characters of AMFI data`);
      
      return this.parseAMFINavData(navData);
    } catch (error) {
      console.error(' Error fetching AMFI NAV data:', error.message);
      throw error;
    }
  }

  // Parse AMFI NAV data from text
  parseAMFINavData(navText) {
    try {
      const lines = navText.split('\n').filter(line => line.trim());
      const funds = [];
      let currentFundHouse = '';
      let currentCategory = '';
      
      for (const line of lines) {
        const trimmedLine = line.trim();
        
        // Skip headers and empty lines
        if (trimmedLine.includes('Scheme Code') || 
            trimmedLine.includes('Open Ended Schemes') ||
            trimmedLine.includes('Close Ended Schemes') ||
            trimmedLine === '' ||
            trimmedLine === ';' ||
            trimmedLine.startsWith('Net Asset Value')) {
          continue;
        }
        
        // Check if line is a fund house header (no semicolons, no INF codes)
        if (!trimmedLine.includes(';') && 
            !trimmedLine.includes('INF') &&
            !trimmedLine.includes('Date') &&
            !trimmedLine.includes('NAV') &&
            !trimmedLine.match(/^\d+;/)) {
          
          // Check if it's a known fund house
          const knownFundHouses = [
            'Aditya Birla Sun Life Mutual Fund',
            'Axis Mutual Fund', 
            'Bajaj Finserv Mutual Fund',
            'Bandhan Mutual Fund',
            'Canara Robeco Mutual Fund',
            'DSP Mutual Fund',
            'Edelweiss Mutual Fund',
            'Franklin Templeton Mutual Fund',
            'HDFC Mutual Fund',
            'ICICI Prudential Mutual Fund',
            'IIFL Mutual Fund',
            'Invesco Mutual Fund',
            'JM Financial Mutual Fund',
            'Kotak Mahindra Mutual Fund',
            'LIC Mutual Fund',
            'L&T Mutual Fund',
            'Mahindra Mutual Fund',
            'Mirae Asset Mutual Fund',
            'Nippon India Mutual Fund',
            'Parag Parikh Mutual Fund',
            'PGIM India Mutual Fund',
            'Quant Mutual Fund',
            'Reliance Mutual Fund',
            'SBI Mutual Fund',
            'Sundaram Mutual Fund',
            'TATA Mutual Fund',
            'Union Mutual Fund',
            'UTI Mutual Fund',
            'White Oak Capital Mutual Fund',
            'BAJAJ Finserv Mutual Fund'
          ];
          
          // Check if this line matches a fund house name
          for (const house of knownFundHouses) {
            if (trimmedLine.toLowerCase().includes(house.toLowerCase())) {
              currentFundHouse = house;
              console.log(`🏢 Found fund house: ${currentFundHouse}`);
              break;
            }
          }
          
          // Check for category headers
          if (trimmedLine.includes('(') && trimmedLine.includes(')')) {
            currentCategory = trimmedLine;
            console.log(`📂 Found category: ${currentCategory}`);
          }
          
          continue;
        }
        
        // Parse fund data line (semicolon-separated) - EXACT 6 COLUMN FORMAT
        if (trimmedLine.includes(';') && trimmedLine.match(/^\d+;/)) {
          const parts = trimmedLine.split(';').map(part => part.trim());
          
          // Handle different column counts (some funds have missing ISINs)
          if (parts.length >= 5) {
            let schemeCode, isinDivPayout, isinGrowth, isinDivReinvestment, schemeName, nav, date;
            
            if (parts.length === 6) {
              // Standard format: 6 columns
              [schemeCode, isinDivPayout, isinDivReinvestment, schemeName, nav, date] = parts;
              isinGrowth = isinDivPayout; // Set to payout ISIN as they share the same column
            } else if (parts.length === 5) {
              // Missing ISIN format: 5 columns
              [schemeCode, isinDivPayout, schemeName, nav, date] = parts;
              isinGrowth = null;
              isinDivReinvestment = null;
            } else if (parts.length >= 7) {
              // Extra column format: handle accordingly
              [schemeCode, isinDivPayout, isinGrowth, isinDivReinvestment, schemeName, nav, date] = parts.slice(0, 7);
            } else {
              // Skip malformed lines
              console.log(`⚠️ Skipping malformed line with ${parts.length} columns: ${trimmedLine.substring(0, 50)}...`);
              continue;
            }
            
            // Clean and validate NAV - THIS IS THE KEY FIX
            let cleanNav = 0;
            if (nav && nav !== '-') {
              // Remove any commas and convert to number
              const navString = nav.toString().replace(/,/g, '').trim();
              cleanNav = parseFloat(navString);
              if (isNaN(cleanNav)) {
                cleanNav = 0;
                console.log(`⚠️ Invalid NAV format: ${nav} for fund ${schemeCode}`);
              }
            }
            
            // Clean date
            const cleanDate = date ? date.trim() : new Date().toISOString().split('T')[0];
            
            // Extract fund type from scheme name
            let fundType = 'Other';
            const lowerName = schemeName.toLowerCase();
            if (lowerName.includes('direct')) {
              fundType = 'Direct';
            } else if (lowerName.includes('regular')) {
              fundType = 'Regular';
            } else if (lowerName.includes('retail')) {
              fundType = 'Retail';
            }
            
            // Extract option type
            let optionType = 'Growth';
            if (lowerName.includes('idcw') || lowerName.includes('dividend')) {
              optionType = 'IDCW';
            } else if (lowerName.includes('growth')) {
              optionType = 'Growth';
            } else if (lowerName.includes('bonus')) {
              optionType = 'Bonus';
            }
            
            // Enhanced fund house extraction
            let fundHouse = currentFundHouse || this.extractFundHouse(schemeName);
            
            // Enhanced category extraction
            let category = this.extractCategory(schemeName);
            if (currentCategory && (!category || category === 'Other')) {
              category = this.extractCategoryFromHeader(currentCategory);
            }
            
            // Risk level estimation
            let riskLevel = 'Medium';
            if (category.includes('Debt') || category.includes('Liquid') || category.includes('Banking')) {
              riskLevel = 'Low';
            } else if (category.includes('Equity') || category.includes('ELSS')) {
              riskLevel = 'High';
            }
            
            const fund = {
              fundCode: schemeCode.trim(),
              isin: (isinGrowth && isinGrowth !== '-') ? isinGrowth.trim() : undefined,
              name: schemeName.replace(/\s+/g, ' ').trim(),
              fundHouse: fundHouse,
              category: category,
              fundType: fundType,
              optionType: optionType,
              nav: cleanNav, // This should now be correctly parsed
              navDate: cleanDate,
              riskLevel: riskLevel,
              lastUpdated: new Date().toISOString(),
              dataSource: 'AMFI'
            };
            
            // Add estimated metrics
            fund.aum = this.estimateAUM(fund);
            fund.expenseRatio = this.estimateExpenseRatio(fund);
            fund.returns = this.estimateReturns(fund);
            fund.benchmark = this.getBenchmark(category);
            fund.riskMetrics = this.estimateRiskMetrics(fund);
            
            funds.push(fund);
            console.log(`✅ Parsed fund: ${fund.name} (${fund.fundHouse}) - NAV: ₹${fund.nav}`);
          }
        }
      }
      
      console.log(`📊 Successfully parsed ${funds.length} funds from AMFI data`);
      return funds;
      
    } catch (error) {
      console.error('❌ Error parsing AMFI NAV data:', error.message);
      throw error;
    }
  }

  // Extract category from category header
  extractCategoryFromHeader(categoryHeader) {
    const lowerHeader = categoryHeader.toLowerCase();
    
    if (lowerHeader.includes('equity')) return 'Equity';
    if (lowerHeader.includes('debt')) return 'Debt';
    if (lowerHeader.includes('hybrid')) return 'Hybrid';
    if (lowerHeader.includes('elss')) return 'ELSS';
    if (lowerHeader.includes('index')) return 'Index';
    if (lowerHeader.includes('liquid')) return 'Liquid';
    if (lowerHeader.includes('international')) return 'International';
    if (lowerHeader.includes('gold')) return 'Gold';
    if (lowerHeader.includes('banking') && lowerHeader.includes('psu')) return 'Banking & PSU';
    if (lowerHeader.includes('corporate')) return 'Corporate Bond';
    if (lowerHeader.includes('gilt')) return 'Gilt';
    if (lowerHeader.includes('money market')) return 'Money Market';
    if (lowerHeader.includes('arbitrage')) return 'Arbitrage';
    if (lowerHeader.includes('capital protection')) return 'Capital Protection';
    if (lowerHeader.includes('fixed maturity')) return 'Fixed Maturity';
    if (lowerHeader.includes('interval')) return 'Interval';
    if (lowerHeader.includes('retirement')) return 'Retirement';
    if (lowerHeader.includes('children')) return 'Children';
    if (lowerHeader.includes('wealth')) return 'Wealth';
    
    return 'Other';
  }

  // Extract fund house from scheme name
  extractFundHouse(schemeName) {
    if (!schemeName) return 'Unknown';
    
    // Extract from scheme code pattern first (more reliable)
    const codeMatch = schemeName.match(/^(\w{3,4})/);
    if (codeMatch) {
      const code = codeMatch[1];
      const fundHouseMap = {
        'INF': 'ICICI Prudential',
        'UTI': 'UTI Mutual Fund',
        'HDF': 'HDFC Mutual Fund',
        'ICI': 'ICICI Prudential',
        'SBI': 'SBI Mutual Fund',
        'AXI': 'Axis Mutual Fund',
        'KOT': 'Kotak Mahindra',
        'DSP': 'DSP Mutual Fund',
        'TA': 'TATA Mutual Fund',
        'L&T': 'L&T Mutual Fund',
        'IDFC': 'IDFC Mutual Fund',
        'BNP': 'BNP Paribas',
        'SUN': 'Aditya Birla Sun Life',
        'REL': 'Reliance Mutual Fund',
        'NIP': 'Nippon India Mutual Fund',
        'MIRAE': 'Mirae Asset',
        'CAN': 'Canara Robeco',
        'MAH': 'Mahindra Mutual Fund',
        'BAJ': 'BAJAJ Finserv',
        'PPF': 'PPFAS Mutual Fund',
        'IIFL': 'IIFL Mutual Fund',
        'QUANT': 'Quant Mutual Fund',
        'ED': 'Edelweiss',
        'HSBC': 'HSBC Mutual Fund',
        'JMF': 'JM Financial Mutual Fund',
        'MOT': 'Motilal Oswal',
        'LIC': 'LIC Mutual Fund',
        'ITI': 'ITI Mutual Fund',
        'SUND': 'Sundaram Mutual Fund',
        'UNI': 'Union Mutual Fund',
        'BHAR': 'BHARTIPELAG',
        'INV': 'Invesco Mutual Fund',
        'PGIM': 'PGIM India Mutual Fund',
        'WHITEOAK': 'White Oak Capital',
        'TATA': 'TATA Mutual Fund',
        'FRANKLIN': 'Franklin Templeton',
        'DSP': 'DSP Mutual Fund',
        'KOTAK': 'Kotak Mahindra',
        'ABSL': 'Aditya Birla Sun Life'
      };
      
      if (fundHouseMap[code]) {
        return fundHouseMap[code];
      }
    }
    
    // Fallback to name-based extraction
    const fundHouses = [
      'HDFC', 'ICICI Prudential', 'SBI', 'Axis', 'Kotak', 'Aditya Birla Sun Life',
      'Reliance', 'Nippon India', 'UTI', 'DSP', 'Tata', 'Mahindra',
      'Franklin Templeton', 'Invesco', 'Mirae Asset', 'Canara Robeco',
      'IDFC', 'Bandhan', 'Parag Parikh', 'Edelweiss', 'PGIM India',
      'IIFL', 'Quant', 'Sundaram', 'Union', 'JM Financial',
      'HSBC', 'BNP Paribas', 'Baroda', 'Dhanuka', 'LIC',
      'ICICI', 'UTI Mutual Fund', 'HDFC Mutual Fund', 'Axis Mutual Fund',
      'Kotak Mahindra', 'DSP Mutual Fund', 'TATA Mutual Fund',
      'Aditya Birla Sun Life', 'Reliance Mutual Fund', 'Nippon India Mutual Fund',
      'Mahindra Mutual Fund', 'Franklin Templeton', 'Invesco Mutual Fund',
      'Canara Robeco', 'IDFC Mutual Fund', 'Bandhan Mutual Fund',
      'Parag Parikh Mutual Fund', 'Edelweiss Mutual Fund', 'PGIM India Mutual Fund',
      'IIFL Mutual Fund', 'Quant Mutual Fund', 'Sundaram Mutual Fund',
      'Union Mutual Fund', 'JM Financial Mutual Fund', 'HSBC Mutual Fund',
      'BNP Paribas Mutual Fund', 'LIC Mutual Fund', 'ITI Mutual Fund',
      'Sundaram Mutual Fund', 'BhartiPe Lag', 'White Oak Capital',
      'Motilal Oswal', 'BAJAJ Finserv', 'PPFAS Mutual Fund',
      'Mahindra & Mahindra', 'TATA Mutual Fund', 'L&T Mutual Fund'
    ];

    const lowerName = schemeName.toLowerCase();
    
    // Priority-based matching with exact names first
    for (const house of fundHouses) {
      if (lowerName.includes(house.toLowerCase())) {
        return house;
      }
    }
    
    // Generic fallbacks
    if (lowerName.includes('hdfc')) return 'HDFC';
    if (lowerName.includes('icici')) return 'ICICI Prudential';
    if (lowerName.includes('sbi')) return 'SBI';
    if (lowerName.includes('axis')) return 'Axis';
    if (lowerName.includes('kotak')) return 'Kotak';
    if (lowerName.includes('aditya birla')) return 'Aditya Birla Sun Life';
    if (lowerName.includes('reliance')) return 'Reliance';
    if (lowerName.includes('nippon')) return 'Nippon India';
    if (lowerName.includes('uti')) return 'UTI';
    if (lowerName.includes('dsp')) return 'DSP';
    if (lowerName.includes('tata')) return 'Tata';
    if (lowerName.includes('mahindra')) return 'Mahindra';
    if (lowerName.includes('franklin')) return 'Franklin Templeton';
    if (lowerName.includes('invesco')) return 'Invesco';
    if (lowerName.includes('mirae')) return 'Mirae Asset';
    if (lowerName.includes('canara')) return 'Canara Robeco';
    if (lowerName.includes('idfc')) return 'IDFC';
    if (lowerName.includes('bandhan')) return 'Bandhan';
    if (lowerName.includes('parag parikh')) return 'Parag Parikh';
    if (lowerName.includes('edelweiss')) return 'Edelweiss';
    if (lowerName.includes('pgim')) return 'PGIM India';
    if (lowerName.includes('iifl')) return 'IIFL';
    if (lowerName.includes('quant')) return 'Quant';
    if (lowerName.includes('sundaram')) return 'Sundaram';
    if (lowerName.includes('union')) return 'Union';
    if (lowerName.includes('jm')) return 'JM Financial';
    if (lowerName.includes('hsbc')) return 'HSBC';
    if (lowerName.includes('bnp')) return 'BNP Paribas';
    if (lowerName.includes('lic')) return 'LIC';
    if (lowerName.includes('iti')) return 'ITI';
    if (lowerName.includes('bajaj') || lowerName.includes('finserv')) return 'BAJAJ Finserv';
    if (lowerName.includes('whiteoak')) return 'White Oak Capital';
    if (lowerName.includes('motilal')) return 'Motilal Oswal';
    if (lowerName.includes('bharti')) return 'BHARTIPELAG';
    if (lowerName.includes('lt')) return 'L&T';
    if (lowerName.includes('l&t')) return 'L&T Mutual Fund';
    
    return 'Other';
  }

  // Extract category from scheme name
  extractCategory(schemeName) {
    if (!schemeName) return 'Other';
    
    const lowerName = schemeName.toLowerCase();
    
    // Enhanced category detection with specific patterns
    if (lowerName.includes('banking') && lowerName.includes('psu')) {
      return 'Banking & PSU';
    }
    if (lowerName.includes('corporate') && lowerName.includes('bond')) {
      return 'Corporate Bond';
    }
    if (lowerName.includes('gilt')) {
      return 'Gilt';
    }
    if (lowerName.includes('money market')) {
      return 'Money Market';
    }
    if (lowerName.includes('liquid')) {
      return 'Liquid';
    }
    if (lowerName.includes('arbitrage')) {
      return 'Arbitrage';
    }
    if (lowerName.includes('capital protection')) {
      return 'Capital Protection';
    }
    if (lowerName.includes('fixed maturity') || lowerName.includes('fmp')) {
      return 'Fixed Maturity';
    }
    if (lowerName.includes('interval')) {
      return 'Interval';
    }
    if (lowerName.includes('retirement') || lowerName.includes('nps')) {
      return 'Retirement';
    }
    if (lowerName.includes('children') || lowerName.includes('kid')) {
      return 'Children';
    }
    if (lowerName.includes('wealth') || lowerName.includes('savings')) {
      return 'Wealth';
    }
    if (lowerName.includes('elss') || lowerName.includes('tax saver')) {
      return 'ELSS';
    }
    if (lowerName.includes('index') && lowerName.includes('fund')) {
      return 'Index';
    }
    if (lowerName.includes('international') || lowerName.includes('fof') || lowerName.includes('overseas')) {
      return 'International';
    }
    if (lowerName.includes('gold') || lowerName.includes('precious')) {
      return 'Gold';
    }
    if (lowerName.includes('hybrid') || lowerName.includes('balanced') || lowerName.includes('asset allocation')) {
      return 'Hybrid';
    }
    if (lowerName.includes('equity') || lowerName.includes('growth') || lowerName.includes('large cap') || 
        lowerName.includes('mid cap') || lowerName.includes('small cap') || lowerName.includes('multi cap')) {
      return 'Equity';
    }
    if (lowerName.includes('debt') || lowerName.includes('income') || lowerName.includes('bond') || 
        lowerName.includes('credit') || lowerName.includes('psu') || lowerName.includes('banking')) {
      return 'Debt';
    }
    
    return 'Other';
  }

  // Extract scheme type
  extractSchemeType(schemeName) {
    if (!schemeName) return 'Open Ended';
    
    const lowerName = schemeName.toLowerCase();
    
    if (lowerName.includes('direct')) {
      return lowerName.includes('regular') ? 'Regular' : 'Direct';
    } else if (lowerName.includes('regular')) {
      return 'Regular';
    }
    
    return 'Direct';
  }

  // Get all mutual funds from AMFI
  async getAllFunds() {
    try {
      // Check memory cache first
      if (this.cachedAmfiData && this.lastCacheTime && (Date.now() - this.lastCacheTime < this.cacheDuration)) {
        console.log('📦 Serving AMFI funds from memory cache');
        return this.cachedAmfiData;
      }

      // If already fetching, wait for the existing promise to resolve to prevent concurrent memory crashes
      if (this.fetchPromise) {
        console.log('⏳ Waiting for concurrent AMFI data fetch to complete...');
        return await this.fetchPromise;
      }

      console.log('🔄 Fetching AMFI funds (cache miss)...');
      
      this.fetchPromise = this.fetchAMFINavData().then(amfiFunds => {
        console.log(`✅ Successfully fetched and parsed ${amfiFunds.length} AMFI funds`);
        this.cachedAmfiData = amfiFunds;
        this.lastCacheTime = Date.now();
        this.fetchPromise = null;
        return amfiFunds;
      }).catch(error => {
        this.fetchPromise = null;
        throw error;
      });

      return await this.fetchPromise;
    } catch (error) {
      console.error('❌ Failed to fetch AMFI data, falling back to sample data:', error.message);
      return this.getSampleData();
    }
  }

  // Format AMFI fund data to our standard format
  formatAMFIFundData(amfiFunds) {
    return amfiFunds.map(fund => ({
      _id: fund.schemeCode,
      name: fund.schemeName,
      fundHouse: fund.fundHouse,
      category: fund.category,
      fundType: fund.schemeType,
      riskLevel: this.assessRiskLevel(fund),
      nav: fund.nav,
      navDate: fund.navDate,
      aum: this.estimateAUM(fund),
      expenseRatio: this.estimateExpenseRatio(fund),
      benchmark: this.getBenchmark(fund.category),
      returns: this.estimateReturns(fund),
      riskMetrics: this.estimateRiskMetrics(fund),
      isin: fund.isinGrowth || fund.isinDividend,
      lastUpdated: fund.lastUpdated,
      dataSource: 'AMFI'
    }));
  }

  // Estimate AUM based on fund characteristics
  estimateAUM(fund) {
    // This is a rough estimation - in production, you'd get actual AUM from AMFI
    const categoryMultipliers = {
      'Equity': 5000000000, // 5000 Cr average
      'Debt': 2000000000,    // 2000 Cr average
      'Hybrid': 3000000000,   // 3000 Cr average
      'ELSS': 1500000000,     // 1500 Cr average
      'Liquid': 1000000000,    // 1000 Cr average
      'Index': 2500000000,    // 2500 Cr average
      'Gold': 500000000,       // 500 Cr average
      'International': 800000000 // 800 Cr average
    };

    return categoryMultipliers[fund.category] || 1000000000;
  }

  // Estimate expense ratio
  estimateExpenseRatio(fund) {
    const categoryRatios = {
      'Equity': 1.8,
      'Debt': 0.8,
      'Hybrid': 1.5,
      'ELSS': 2.2,
      'Liquid': 0.3,
      'Index': 0.5,
      'Gold': 1.0,
      'International': 1.2
    };

    return categoryRatios[fund.category] || 1.5;
  }

  // Get benchmark based on category
  getBenchmark(category) {
    const benchmarks = {
      'Equity': 'NIFTY 50 TRI',
      'Debt': 'CRISIL Composite Bond Fund Index',
      'Hybrid': 'NIFTY 50 Hybrid Index',
      'ELSS': 'NIFTY 500 TRI',
      'Liquid': 'NIFTY Liquid',
      'Index': category.includes('NIFTY') ? 'NIFTY 50' : 'SENSEX',
      'Gold': 'Domestic Price of Gold',
      'International': 'MSCI World Index'
    };

    return benchmarks[category] || 'NIFTY 50';
  }

  // Estimate returns based on category and NAV
  estimateReturns(fund) {
    const baseReturns = {
      'Equity': { '1y': 12.5, '3y': 14.2, '5y': 15.8 },
      'Debt': { '1y': 7.2, '3y': 7.8, '5y': 8.1 },
      'Hybrid': { '1y': 10.5, '3y': 11.8, '5y': 12.9 },
      'ELSS': { '1y': 13.8, '3y': 15.2, '5y': 16.5 },
      'Liquid': { '1y': 6.5, '3y': 6.8, '5y': 7.0 },
      'Index': { '1y': 11.8, '3y': 13.2, '5y': 14.5 },
      'Gold': { '1y': 8.5, '3y': 9.2, '5y': 10.1 },
      'International': { '1y': 9.8, '3y': 10.5, '5y': 11.2 }
    };

    return baseReturns[fund.category] || { '1y': 10.0, '3y': 11.0, '5y': 12.0 };
  }

  // Estimate risk metrics
  estimateRiskMetrics(fund) {
    const baseRiskMetrics = {
      'Equity': { standardDeviation: 15.5, beta: 0.95, sharpeRatio: 0.89, alpha: 2.34 },
      'Debt': { standardDeviation: 4.2, beta: 0.25, sharpeRatio: 1.45, alpha: 0.85 },
      'Hybrid': { standardDeviation: 9.8, beta: 0.65, sharpeRatio: 1.12, alpha: 1.56 },
      'ELSS': { standardDeviation: 16.8, beta: 1.05, sharpeRatio: 0.82, alpha: 2.78 },
      'Liquid': { standardDeviation: 1.2, beta: 0.05, sharpeRatio: 2.85, alpha: 0.32 },
      'Index': { standardDeviation: 14.2, beta: 1.00, sharpeRatio: 0.92, alpha: 0.00 },
      'Gold': { standardDeviation: 12.5, beta: 0.15, sharpeRatio: 0.65, alpha: 1.23 },
      'International': { standardDeviation: 13.8, beta: 0.85, sharpeRatio: 0.78, alpha: 1.89 }
    };

    return baseRiskMetrics[fund.category] || { 
      standardDeviation: 12.0, 
      beta: 0.75, 
      sharpeRatio: 0.95, 
      alpha: 1.5 
    };
  }

  // Assess risk level
  assessRiskLevel(fund) {
    const category = fund.category;
    
    if (category === 'Debt' || category === 'Liquid') {
      return 'Low';
    } else if (category === 'Hybrid' || category === 'Index') {
      return 'Medium';
    } else if (category === 'International' || category === 'Gold') {
      return 'Medium-High';
    } else {
      return 'High';
    }
  }

  // Get fund by code
  async getFundByCode(fundCode) {
    try {
      // First try to find in AMFI data
      const amfiFunds = await this.fetchAMFINavData();
      const fund = amfiFunds.find(f => f._id === fundCode);
      
      if (fund) {
        return fund; // Return parsed data directly
      }

      return null;
    } catch (error) {
      console.error('Error fetching fund by code:', error);
      return null;
    }
  }

  // Get AMFI data statistics
  async getAMFIStats() {
    try {
      const amfiFunds = await this.fetchAMFINavData();
      
      const stats = {
        totalFunds: amfiFunds.length,
        lastUpdated: new Date(),
        categories: {},
        fundHouses: {},
        navRange: { min: Infinity, max: 0 }
      };

      amfiFunds.forEach(fund => {
        // Count categories
        stats.categories[fund.category] = (stats.categories[fund.category] || 0) + 1;
        
        // Count fund houses
        stats.fundHouses[fund.fundHouse] = (stats.fundHouses[fund.fundHouse] || 0) + 1;
        
        // Track NAV range
        if (fund.nav > 0) {
          stats.navRange.min = Math.min(stats.navRange.min, fund.nav);
          stats.navRange.max = Math.max(stats.navRange.max, fund.nav);
        }
      });

      return stats;
    } catch (error) {
      console.error('Error getting AMFI stats:', error);
      return null;
    }
  }

  // Get sample data (fallback)
  getSampleData() {
    return [
      {
        _id: '119501',
        name: 'HDFC Equity Fund - Growth',
        fundHouse: 'HDFC',
        category: 'Equity',
        riskLevel: 'High',
        nav: 859.45,
        navDate: '18-Mar-2026',
        aum: 25000000000,
        expenseRatio: 1.65,
        benchmark: 'NIFTY 50 TRI',
        returns: { '1y': 12.5, '3y': 14.2, '5y': 15.8 },
        riskMetrics: { standardDeviation: 15.5, beta: 0.95, sharpeRatio: 0.89, alpha: 2.34 },
        dataSource: 'Sample'
      },
      {
        _id: '119502',
        name: 'ICICI Prudential Bluechip Fund - Growth',
        fundHouse: 'ICICI',
        category: 'Equity',
        riskLevel: 'High',
        nav: 156.78,
        navDate: '18-Mar-2026',
        aum: 18000000000,
        expenseRatio: 1.75,
        benchmark: 'NIFTY 50 TRI',
        returns: { '1y': 11.8, '3y': 13.5, '5y': 14.9 },
        riskMetrics: { standardDeviation: 14.8, beta: 0.92, sharpeRatio: 0.85, alpha: 1.95 },
        dataSource: 'Sample'
      }
    ];
  }
}

module.exports = new AMFIService();
