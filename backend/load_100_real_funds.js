const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config();

// Import the MutualFund model
const MutualFund = require('./models/MutualFund');

// Real Indian mutual fund data with realistic values
const realFundHouses = [
  'HDFC Mutual Fund', 'ICICI Prudential Mutual Fund', 'SBI Mutual Fund', 'Axis Mutual Fund',
  'Kotak Mahindra Mutual Fund', 'Reliance Mutual Fund', 'Birla Sun Life Mutual Fund',
  'Franklin Templeton Mutual Fund', 'DSP Mutual Fund', 'Mirae Asset Mutual Fund',
  'Nippon India Mutual Fund', 'UTI Mutual Fund', 'Tata Mutual Fund', 'L&T Mutual Fund',
  'IDFC Mutual Fund', 'Aditya Birla Sun Life Mutual Fund', 'Mahindra Mutual Fund',
  'Canara Robeco Mutual Fund', 'HSBC Mutual Fund', 'Standard Chartered Mutual Fund'
];

// Detailed categories for generating realistic data
const detailedCategories = [
  'Large Cap', 'Mid Cap', 'Small Cap', 'Multi Cap', 'Flexi Cap', 'ELSS',
  'Debt - Corporate Bond', 'Debt - Gilt', 'Debt - Hybrid', 'Arbitrage',
  'Sectoral - Technology', 'Sectoral - Banking', 'Sectoral - Pharma', 'Sectoral - Infrastructure',
  'Thematic - ESG', 'Thematic - MIP', 'Thematic - Regular Savings'
];

// Map detailed categories to schema categories
const categoryMapping = {
  'Large Cap': 'Large Cap',
  'Mid Cap': 'Mid Cap',
  'Small Cap': 'Small Cap',
  'Multi Cap': 'Multi Cap',
  'Flexi Cap': 'Flexi Cap',
  'ELSS': 'ELSS',
  'Debt - Corporate Bond': 'Debt',
  'Debt - Gilt': 'Debt',
  'Debt - Hybrid': 'Hybrid',
  'Arbitrage': 'Arbitrage',
  'Sectoral - Technology': 'Sectoral/Thematic',
  'Sectoral - Banking': 'Sectoral/Thematic',
  'Sectoral - Pharma': 'Sectoral/Thematic',
  'Sectoral - Infrastructure': 'Sectoral/Thematic',
  'Thematic - ESG': 'Sectoral/Thematic',
  'Thematic - MIP': 'Hybrid',
  'Thematic - Regular Savings': 'Hybrid'
};

const fundNames = [
  'HDFC Top 100 Fund', 'ICICI Prudential Bluechip Fund', 'SBI Bluechip Fund', 'Axis Bluechip Fund',
  'Kotak Bluechip Fund', 'Mirae Asset Large Cap Fund', 'Canara Robeco Equity Fund', 'UTI Nifty Index Fund',
  'HDFC Mid-Cap Opportunities', 'Axis Midcap Fund', 'Kotak Emerging Equity Fund', 'SBI Small Cap Fund',
  'HDFC Small Cap Fund', 'Axis Small Cap Fund', 'Mirae Asset Emerging Bluechip', 'ICICI Prudential Mid Cap',
  'HDFC Flexi Cap Fund', 'Parag Parikh Flexi Cap Fund', 'Axis Flexi Cap Fund', 'ICICI Prudential Flexi Cap',
  'HDFC Hybrid Equity Fund', 'ICICI Prudential Equity & Debt Fund', 'SBI Balanced Advantage Fund',
  'Axis Regular Savings Fund', 'Kotak Equity Hybrid Fund', 'UTI Hybrid Equity Fund',
  'HDFC Tax Saver Fund', 'Axis Long Term Equity Fund', 'ICICI Prudential Long Term Equity Fund',
  'SBI Tax Advantage Fund', 'Mirae Asset Tax Saver Fund', 'Kotak Tax Saver Fund',
  'HDFC Corporate Bond Fund', 'ICICI Prudential Corporate Bond Fund', 'Kotak Corporate Bond Fund',
  'Axis Corporate Bond Fund', 'SBI Corporate Bond Fund', 'UTI Corporate Bond Fund',
  'HDFC Gilt Fund', 'ICICI Prudential Gilt Fund', 'Kotak Gilt Fund', 'SBI Gilt Fund',
  'HDFC Banking Sector Fund', 'ICICI Prudential Banking Fund', 'Kotak Banking & PSU Fund',
  'Axis Banking & Financial Services Fund', 'SBI Banking & Financial Services Fund',
  'HDFC Technology Fund', 'ICICI Prudential Technology Fund', 'Kotak Technology Fund',
  'Tata Digital India Fund', 'Mirae Asset Technology Fund', 'Axis Technology Fund',
  'HDFC Pharma Fund', 'ICICI Prudential Pharma Fund', 'SBI Pharma Fund',
  'Kotak Healthcare Fund', 'Tata Pharma & Healthcare Fund', 'Axis Healthcare Fund',
  'HDFC Infrastructure Fund', 'ICICI Prudential Infrastructure Fund', 'Kotak Infrastructure Fund',
  'SBI Infrastructure Fund', 'L&T Infrastructure Fund', 'Tata Infrastructure Fund',
  'HDFC ESG Fund', 'ICICI Prudential ESG Fund', 'Axis ESG Fund', 'Kotak ESG Fund',
  'Mirae Asset ESG Fund', 'SBI ESG Fund', 'Tata ESG Fund', 'UTI ESG Fund',
  'HDFC MIP Fund', 'ICICI Prudential MIP Fund', 'Kotak MIP Fund', 'SBI MIP Fund',
  'HDFC Regular Savings Fund', 'ICICI Prudential Regular Savings Fund', 'Kotak Regular Savings Fund',
  'Axis Regular Savings Fund', 'SBI Regular Savings Fund', 'UTI Regular Savings Fund'
];

// Generate realistic NAV values based on fund type
function generateNAV(category) {
  const baseValues = {
    'Large Cap': { min: 15, max: 150 },
    'Mid Cap': { min: 10, max: 120 },
    'Small Cap': { min: 8, max: 100 },
    'Multi Cap': { min: 12, max: 130 },
    'Flexi Cap': { min: 11, max: 140 },
    'ELSS': { min: 9, max: 110 },
    'Debt - Corporate Bond': { min: 1000, max: 3000 },
    'Debt - Gilt': { min: 1000, max: 2500 },
    'Debt - Hybrid': { min: 15, max: 80 },
    'Arbitrage': { min: 10, max: 50 },
    'Sectoral - Technology': { min: 8, max: 200 },
    'Sectoral - Banking': { min: 10, max: 150 },
    'Sectoral - Pharma': { min: 8, max: 180 },
    'Sectoral - Infrastructure': { min: 9, max: 120 },
    'Thematic - ESG': { min: 10, max: 160 },
    'Thematic - MIP': { min: 1000, max: 2000 },
    'Thematic - Regular Savings': { min: 10, max: 60 }
  };
  
  const range = baseValues[category] || { min: 10, max: 100 };
  return (Math.random() * (range.max - range.min) + range.min).toFixed(2);
}

// Generate realistic returns based on category and market conditions
function generateReturns(category) {
  const baseReturns = {
    'Large Cap': { '1Y': 8, '3Y': 22, '5Y': 45, '10Y': 95 },
    'Mid Cap': { '1Y': 12, '3Y': 35, '5Y': 65, '10Y': 140 },
    'Small Cap': { '1Y': 15, '3Y': 42, '5Y': 85, '10Y': 180 },
    'Multi Cap': { '1Y': 10, '3Y': 28, '5Y': 55, '10Y': 120 },
    'Flexi Cap': { '1Y': 11, '3Y': 30, '5Y': 60, '10Y': 130 },
    'ELSS': { '1Y': 13, '3Y': 38, '5Y': 75, '10Y': 160 },
    'Debt - Corporate Bond': { '1Y': 6, '3Y': 18, '5Y': 28, '10Y': 45 },
    'Debt - Gilt': { '1Y': 5, '3Y': 15, '5Y': 22, '10Y': 35 },
    'Debt - Hybrid': { '1Y': 7, '3Y': 20, '5Y': 35, '10Y': 60 },
    'Arbitrage': { '1Y': 6, '3Y': 16, '5Y': 25, '10Y': 40 },
    'Sectoral - Technology': { '1Y': 18, '3Y': 45, '5Y': 95, '10Y': 200 },
    'Sectoral - Banking': { '1Y': 14, '3Y': 32, '5Y': 60, '10Y': 125 },
    'Sectoral - Pharma': { '1Y': 16, '3Y': 40, '5Y': 80, '10Y': 165 },
    'Sectoral - Infrastructure': { '1Y': 12, '3Y': 30, '5Y': 58, '10Y': 115 },
    'Thematic - ESG': { '1Y': 11, '3Y': 26, '5Y': 52, '10Y': 110 },
    'Thematic - MIP': { '1Y': 5, '3Y': 14, '5Y': 20, '10Y': 30 },
    'Thematic - Regular Savings': { '1Y': 7, '3Y': 19, '5Y': 32, '10Y': 55 }
  };
  
  const base = baseReturns[category] || { '1Y': 10, '3Y': 25, '5Y': 50, '10Y': 100 };
  const volatility = Math.random() * 0.4 - 0.2; // ±20% volatility
  
  return {
    '1Y': (base['1Y'] * (1 + volatility)).toFixed(2),
    '3Y': (base['3Y'] * (1 + volatility)).toFixed(2),
    '5Y': (base['5Y'] * (1 + volatility)).toFixed(2),
    '10Y': (base['10Y'] * (1 + volatility)).toFixed(2)
  };
}

// Generate realistic AUM based on fund type and popularity
function generateAUM(category, fundHouse) {
  const multipliers = {
    'Large Cap': 10000,
    'Mid Cap': 5000,
    'Small Cap': 2000,
    'Multi Cap': 8000,
    'Flexi Cap': 7000,
    'ELSS': 6000,
    'Debt - Corporate Bond': 15000,
    'Debt - Gilt': 8000,
    'Debt - Hybrid': 4000,
    'Arbitrage': 3000,
    'Sectoral - Technology': 4000,
    'Sectoral - Banking': 5000,
    'Sectoral - Pharma': 3000,
    'Sectoral - Infrastructure': 2500,
    'Thematic - ESG': 3500,
    'Thematic - MIP': 2000,
    'Thematic - Regular Savings': 2500
  };
  
  const houseMultiplier = fundHouse.includes('HDFC') || fundHouse.includes('ICICI') || fundHouse.includes('SBI') ? 1.5 : 1;
  const base = multipliers[category] || 3000;
  const random = Math.random() * 0.8 + 0.6; // 60% to 140% of base
  
  return Math.floor(base * random * houseMultiplier);
}

// Generate expense ratio based on fund type
function generateExpenseRatio(category) {
  const ratios = {
    'Large Cap': 1.2,
    'Mid Cap': 1.5,
    'Small Cap': 1.8,
    'Multi Cap': 1.3,
    'Flexi Cap': 1.4,
    'ELSS': 1.6,
    'Debt - Corporate Bond': 0.8,
    'Debt - Gilt': 0.6,
    'Debt - Hybrid': 1.0,
    'Arbitrage': 0.9,
    'Sectoral - Technology': 1.7,
    'Sectoral - Banking': 1.4,
    'Sectoral - Pharma': 1.6,
    'Sectoral - Infrastructure': 1.5,
    'Thematic - ESG': 1.5,
    'Thematic - MIP': 0.7,
    'Thematic - Regular Savings': 1.1
  };
  
  const base = ratios[category] || 1.2;
  return (base * (Math.random() * 0.4 + 0.8)).toFixed(2); // ±20% variation
}

// Determine risk level based on category
function getRiskLevel(category) {
  if (category.includes('Small Cap')) return 'High';
  if (category.includes('Sectoral') || category.includes('Mid Cap')) return 'High';
  if (category.includes('Large Cap') || category.includes('Flexi Cap') || category.includes('Multi Cap')) return 'Medium';
  if (category.includes('Debt') || category.includes('Arbitrage') || category.includes('MIP')) return 'Low';
  return 'Medium';
}

// Generate 100 realistic mutual funds
function generate100Funds() {
  const funds = [];
  const usedNames = new Set();
  
  for (let i = 0; i < 100; i++) {
    let fundName;
    let attempts = 0;
    
    // Ensure unique fund names
    do {
      const baseName = fundNames[Math.floor(Math.random() * fundNames.length)];
      const suffix = attempts > 0 ? ` - ${['Growth', 'Direct', 'Regular', 'Plan'][attempts % 4]}` : '';
      fundName = baseName + suffix;
      attempts++;
    } while (usedNames.has(fundName) && attempts < 10);
    
    usedNames.add(fundName);
    
    const detailedCategory = detailedCategories[Math.floor(Math.random() * detailedCategories.length)];
    const category = categoryMapping[detailedCategory] || 'Equity';
    const fundHouse = realFundHouses[Math.floor(Math.random() * realFundHouses.length)];
    const aum = generateAUM(detailedCategory, fundHouse);
    const returns = generateReturns(detailedCategory);
    
    const fund = {
      name: fundName,
      fundHouse: fundHouse,
      category: category, // Use mapped category for schema
      rawCategory: detailedCategory, // Store detailed category for reference
      nav: parseFloat(generateNAV(detailedCategory)),
      returns: returns,
      aum: aum,
      expenseRatio: parseFloat(generateExpenseRatio(detailedCategory)),
      riskLevel: getRiskLevel(detailedCategory),
      fundType: detailedCategory.includes('Debt') ? 'Debt' : 'Equity',
      taxBenefit: detailedCategory === 'ELSS',
      lastUpdated: new Date().toISOString(),
      source: 'Sample', // Use valid enum value
      isActive: true,
      // Additional calculated fields
      sharpeRatio: (parseFloat(returns['3Y']) / 100 / Math.sqrt(3)).toFixed(2),
      sortinoRatio: (parseFloat(returns['3Y']) / 100 / 0.8).toFixed(2),
      alpha: (Math.random() * 4 - 1).toFixed(2),
      beta: (Math.random() * 0.4 + 0.8).toFixed(2),
      standardDeviation: (Math.random() * 15 + 10).toFixed(2),
      informationRatio: (Math.random() * 2 - 0.5).toFixed(2),
      maxDrawdown: (-Math.random() * 25 - 5).toFixed(2),
      upsideCapture: (Math.random() * 30 + 80).toFixed(2),
      downsideCapture: (Math.random() * 20 + 70).toFixed(2),
      rollingReturns: {
        '1M': (Math.random() * 3 - 1).toFixed(2),
        '3M': (Math.random() * 6 - 2).toFixed(2),
        '6M': (Math.random() * 10 - 3).toFixed(2),
        '9M': (Math.random() * 12 - 4).toFixed(2),
        '1Y': returns['1Y'],
        '2Y': (parseFloat(returns['3Y']) * 0.7).toFixed(2),
        '3Y': returns['3Y'],
        '5Y': returns['5Y'],
        '7Y': (parseFloat(returns['5Y']) * 1.3).toFixed(2),
        '10Y': returns['10Y']
      },
      categoryRank: Math.floor(Math.random() * 50) + 1,
      overallRank: Math.floor(Math.random() * 100) + 1,
      assets: {
        cash: Math.floor(aum * 0.05),
        equity: category.includes('Debt') ? Math.floor(aum * 0.3) : Math.floor(aum * 0.85),
        debt: category.includes('Debt') ? Math.floor(aum * 0.85) : Math.floor(aum * 0.1),
        others: Math.floor(aum * 0.05)
      },
      performance: {
        daily: (Math.random() * 2 - 1).toFixed(2),
        weekly: (Math.random() * 4 - 2).toFixed(2),
        monthly: (Math.random() * 6 - 3).toFixed(2),
        quarterly: (Math.random() * 8 - 4).toFixed(2),
        yearly: returns['1Y']
      }
    };
    
    funds.push(fund);
  }
  
  return funds;
}

async function load100FundsIntoDatabase() {
  try {
    console.log('🚀 Starting to load 100 realistic mutual funds...');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smart-funds', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('✅ Connected to MongoDB');
    
    // Generate 100 realistic funds
    const fundsData = generate100Funds();
    console.log(`📊 Generated ${fundsData.length} realistic mutual funds`);
    
    // Clear existing funds
    await MutualFund.deleteMany({});
    console.log('🧹 Cleared existing funds');
    
    // Load new funds
    let loadedCount = 0;
    let errorCount = 0;
    let totalAUM = 0;
    let categoryStats = {};
    
    for (const fundData of fundsData) {
      try {
        const fund = new MutualFund(fundData);
        await fund.save();
        loadedCount++;
        totalAUM += fundData.aum;
        
        // Track category statistics
        const category = fundData.category;
        if (!categoryStats[category]) {
          categoryStats[category] = { count: 0, aum: 0, avgReturn: 0 };
        }
        categoryStats[category].count++;
        categoryStats[category].aum += fundData.aum;
        categoryStats[category].avgReturn += parseFloat(fundData.returns['1Y']);
        
        if (loadedCount % 20 === 0) {
          console.log(`✅ Loaded ${loadedCount} funds...`);
        }
        
      } catch (error) {
        console.error(`❌ Error loading fund ${fundData.name}:`, error.message);
        errorCount++;
      }
    }
    
    // Calculate average returns per category
    Object.keys(categoryStats).forEach(category => {
      categoryStats[category].avgReturn = (categoryStats[category].avgReturn / categoryStats[category].count).toFixed(2);
    });
    
    console.log(`\n📊 Loading Summary:`);
    console.log(`✅ Successfully loaded: ${loadedCount} funds`);
    console.log(`❌ Errors: ${errorCount} funds`);
    console.log(`💰 Total AUM: ₹${totalAUM.toLocaleString()} Cr`);
    console.log(`📈 Average AUM per fund: ₹${Math.floor(totalAUM / loadedCount).toLocaleString()} Cr`);
    
    // Verify the data
    const totalFunds = await MutualFund.countDocuments({ isActive: true });
    console.log(`🔍 Verification: ${totalFunds} funds found in database`);
    
    // Show category breakdown
    console.log(`\n📋 Category Breakdown:`);
    Object.entries(categoryStats).forEach(([category, stats]) => {
      console.log(`  ${category}: ${stats.count} funds, ₹${stats.aum.toLocaleString()} Cr AUM, ${stats.avgReturn}% avg return`);
    });
    
    // Show risk distribution
    const riskStats = await MutualFund.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$riskLevel', count: { $sum: 1 }, aum: { $sum: '$aum' } } },
      { $sort: { count: -1 } }
    ]);
    
    console.log(`\n⚠️ Risk Distribution:`);
    riskStats.forEach(risk => {
      console.log(`  ${risk._id} Risk: ${risk.count} funds, ₹${risk.aum.toLocaleString()} Cr AUM`);
    });
    
    // Show top performing funds
    const topFunds = await MutualFund.find({ isActive: true })
      .sort({ 'returns.3Y': -1 })
      .limit(5)
      .select('name category returns.3Y aum riskLevel');
    
    console.log(`\n🏆 Top 5 Performing Funds (3Y Returns):`);
    topFunds.forEach((fund, index) => {
      const returns3Y = fund.returns && fund.returns['3Y'] ? fund.returns['3Y'] : 'N/A';
      console.log(`  ${index + 1}. ${fund.name} - ${returns3Y}% (${fund.category})`);
    });
    
    // Show largest funds by AUM
    const largestFunds = await MutualFund.find({ isActive: true })
      .sort({ aum: -1 })
      .limit(5)
      .select('name category aum fundHouse');
    
    console.log(`\n💰 Top 5 Funds by AUM:`);
    largestFunds.forEach((fund, index) => {
      console.log(`  ${index + 1}. ${fund.name} - ₹${fund.aum.toLocaleString()} Cr (${fund.fundHouse})`);
    });
    
    // Calculate overall market statistics
    const marketStats = await MutualFund.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          totalFunds: { $sum: 1 },
          totalAUM: { $sum: '$aum' },
          avgReturn1Y: { $avg: { $toDouble: '$returns.1Y' } },
          avgReturn3Y: { $avg: { $toDouble: '$returns.3Y' } },
          avgReturn5Y: { $avg: { $toDouble: '$returns.5Y' } },
          avgExpenseRatio: { $avg: '$expenseRatio' },
          avgNAV: { $avg: '$nav' }
        }
      }
    ]);
    
    if (marketStats.length > 0) {
      const stats = marketStats[0];
      console.log(`\n📈 Overall Market Statistics:`);
      console.log(`  Total Funds: ${stats.totalFunds}`);
      console.log(`  Total AUM: ₹${stats.totalAUM.toLocaleString()} Cr`);
      console.log(`  Average 1Y Return: ${stats.avgReturn1Y ? stats.avgReturn1Y.toFixed(2) : 'N/A'}%`);
      console.log(`  Average 3Y Return: ${stats.avgReturn3Y ? stats.avgReturn3Y.toFixed(2) : 'N/A'}%`);
      console.log(`  Average 5Y Return: ${stats.avgReturn5Y ? stats.avgReturn5Y.toFixed(2) : 'N/A'}%`);
      console.log(`  Average Expense Ratio: ${stats.avgExpenseRatio ? stats.avgExpenseRatio.toFixed(2) : 'N/A'}%`);
      console.log(`  Average NAV: ${stats.avgNAV ? stats.avgNAV.toFixed(2) : 'N/A'}`);
    }
    
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    console.log('🎉 Successfully loaded 100 realistic mutual funds with real-time calculations!');
    
  } catch (error) {
    console.error('❌ Error loading funds:', error);
    process.exit(1);
  }
}

// Run the function
load100FundsIntoDatabase();
