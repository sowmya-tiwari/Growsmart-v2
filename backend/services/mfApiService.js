const axios = require('axios');

class MfApiService {
  constructor() {
    this.baseURL = 'https://api.mfapi.in/mf';
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
  }

  async fetchAllMutualFunds() {
    try {
      console.log('🔄 Fetching mutual funds from local database...');
      
      // Always use local database instead of MF API
      const Fund = require('../models/Fund');
      const funds = await Fund.find({ isActive: true });
      
      if (funds && funds.length > 0) {
        console.log(`✅ Successfully loaded ${funds.length} funds from local database`);
        return funds;
      } else {
        // Fallback to sample data if database is empty
        console.log('📄 Database empty, using sample data');
        const sampleFunds = require('../data/sampleFunds');
        return this.processFundData(sampleFunds);
      }
    } catch (error) {
      console.error('💥 Error fetching from database:', error.message);
      
      // Return cached data if available
      const cached = this.cache.get('all_funds');
      if (cached && (Date.now() - cached.timestamp) < this.cacheTimeout) {
        console.log('Using cached fund data');
        return cached.data;
      }
      
      // Final fallback to sample data
      console.log('Using sample data as final fallback');
      const sampleFunds = require('../data/sampleFunds');
      return this.processFundData(sampleFunds);
    }
  }

  processFundData(rawFunds) {
    return rawFunds.map(fund => {
      // Categorize by market cap based on AUM
      const marketCapCategory = this.getMarketCapCategory(fund.aum || fund.assets || 0);
      
      // Calculate risk level based on fund type and performance
      const riskLevel = this.getRiskLevel(fund);
      
      // Extract returns data
      const returns = this.extractReturns(fund);
      
      // Calculate composite score
      const compositeScore = this.calculateCompositeScore(fund, returns);

      return {
        _id: fund.schemeCode || Math.random().toString(36).substr(2, 9),
        fundName: fund.schemeName || 'Unknown Fund',
        fundHouse: fund.amcName || 'Unknown AMC',
        category: this.standardizeCategory(fund.category || fund.type || 'Other'),
        nav: parseFloat(fund.nav || fund.currentNav || 100),
        previousNav: parseFloat(fund.previousNav || fund.lastNav || 100),
        aum: parseFloat(fund.aum || fund.assets || 0),
        marketCap: marketCapCategory,
        marketCapValue: parseFloat(fund.aum || fund.assets || 0),
        riskLevel: riskLevel,
        returns: returns,
        compositeScore: compositeScore,
        expenseRatio: parseFloat(fund.expenseRatio || 1.5),
        inceptionDate: fund.inceptionDate || fund.launchDate || new Date().toISOString(),
        lockInPeriod: fund.lockInPeriod || 0,
        exitLoad: parseFloat(fund.exitLoad || 0),
        isActive: true,
        lastUpdated: new Date(),
        // Additional fields for real-time simulation
        volume: Math.floor(Math.random() * 10000000) + 100000,
        priceChange: this.calculatePriceChange(fund.nav, fund.previousNav),
        changePercent: this.calculatePercentChange(fund.nav, fund.previousNav),
        stockPrice: parseFloat(fund.nav || fund.currentNav || 100),
        // Additional metadata
        schemeType: fund.schemeType || 'Open-ended',
        plan: fund.plan || 'Growth',
        isin: fund.isin || '',
        tag: fund.tag || '',
        rating: fund.rating || 'Not Rated',
        minInvestment: parseFloat(fund.minInvestment || 500),
        maxInvestment: parseFloat(fund.maxInvestment || 10000000),
        sipMinInvestment: parseFloat(fund.sipMinInvestment || 500)
      };
    });
  }

  getMarketCapCategory(aum) {
    if (!aum || aum === 0) return 'Small Cap';
    
    const aumInCrore = aum / 10000000; // Convert to crore (1 crore = 10 million)
    
    if (aumInCrore < 1000) {
      return 'Small Cap';
    } else if (aumInCrore < 5000) {
      return 'Mid Cap';
    } else if (aumInCrore < 20000) {
      return 'Large Cap';
    } else {
      return 'Mega Cap';
    }
  }

  getRiskLevel(fund) {
    const category = (fund.category || fund.type || '').toLowerCase();
    const navChange = Math.abs(this.calculatePercentChange(fund.nav, fund.previousNav));
    
    // Equity funds generally have higher risk
    if (category.includes('equity') || category.includes('growth') || category.includes('aggressive')) {
      if (navChange > 5) return 'High';
      if (navChange > 2) return 'Medium';
      return 'Low';
    }
    
    // Debt funds have lower risk
    if (category.includes('debt') || category.includes('income') || category.includes('liquid')) {
      return 'Low';
    }
    
    // Hybrid funds have medium risk
    if (category.includes('hybrid') || category.includes('balanced') || category.includes('conservative')) {
      return 'Medium';
    }
    
    // Default risk assessment
    if (navChange > 4) return 'High';
    if (navChange > 2) return 'Medium';
    return 'Low';
  }

  extractReturns(fund) {
    return {
      oneYear: {
        absolute: parseFloat(fund.returns1y || fund.year1Return || 0),
        percentage: parseFloat(fund.returns1yPercent || fund.year1ReturnPercent || 0)
      },
      threeYear: {
        absolute: parseFloat(fund.returns3y || fund.year3Return || 0),
        percentage: parseFloat(fund.returns3yPercent || fund.year3ReturnPercent || 0)
      },
      fiveYear: {
        absolute: parseFloat(fund.returns5y || fund.year5Return || 0),
        percentage: parseFloat(fund.returns5yPercent || fund.year5ReturnPercent || 0)
      },
      sinceInception: {
        absolute: parseFloat(fund.returnsSinceInception || fund.sinceInceptionReturn || 0),
        percentage: parseFloat(fund.returnsSinceInceptionPercent || fund.sinceInceptionReturnPercent || 0)
      }
    };
  }

  calculateCompositeScore(fund, returns) {
    let score = 50; // Base score
    
    // Performance score (40% weight)
    const oneYearReturn = returns.oneYear.percentage;
    if (oneYearReturn > 15) score += 20;
    else if (oneYearReturn > 10) score += 15;
    else if (oneYearReturn > 5) score += 10;
    else if (oneYearReturn > 0) score += 5;
    else score -= 10;
    
    // Risk-adjusted returns (30% weight)
    const riskMultiplier = fund.riskLevel === 'Low' ? 1.2 : 
                        fund.riskLevel === 'Medium' ? 1.0 : 0.8;
    score += (oneYearReturn * riskMultiplier) / 2;
    
    // Expense ratio (20% weight) - lower is better
    const expenseRatio = parseFloat(fund.expenseRatio || 1.5);
    if (expenseRatio < 0.5) score += 10;
    else if (expenseRatio < 1.0) score += 5;
    else if (expenseRatio > 2.0) score -= 10;
    
    // AUM score (10% weight)
    const aum = parseFloat(fund.aum || 0);
    if (aum > 10000) score += 5; // Large cap
    else if (aum > 1000) score += 3; // Mid cap
    
    return Math.min(100, Math.max(0, score));
  }

  standardizeCategory(category) {
    const standardized = category.toLowerCase().trim();
    
    // Map various category names to standard ones
    const categoryMap = {
      'large cap': 'Large Cap',
      'mid cap': 'Mid Cap',
      'small cap': 'Small Cap',
      'equity': 'Equity',
      'debt': 'Debt',
      'hybrid': 'Hybrid',
      'balanced': 'Hybrid',
      'liquid': 'Liquid',
      'tax saving': 'Tax Saving',
      'elss': 'ELSS',
      'index': 'Index',
      'sectoral': 'Sectoral',
      'thematic': 'Thematic'
    };
    
    return categoryMap[standardized] || 
           standardized.charAt(0).toUpperCase() + standardized.slice(1) || 
           'Other';
  }

  calculatePriceChange(currentNav, previousNav) {
    if (!currentNav || !previousNav) return 0;
    return currentNav - previousNav;
  }

  calculatePercentChange(currentNav, previousNav) {
    if (!currentNav || !previousNav || previousNav === 0) return 0;
    return ((currentNav - previousNav) / previousNav) * 100;
  }

  async getCachedData() {
    const cached = this.cache.get('all_funds');
    if (cached && (Date.now() - cached.timestamp) < this.cacheTimeout) {
      return cached.data;
    }
    return null;
  }

  clearCache() {
    this.cache.clear();
  }
}

module.exports = new MfApiService();
