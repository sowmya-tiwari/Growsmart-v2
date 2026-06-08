const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config();

// Import the MutualFund model
const MutualFund = require('./models/MutualFund');

async function loadFundsIntoDatabase() {
  try {
    console.log('🚀 Starting to load funds into database...');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smart-funds', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('✅ Connected to MongoDB');
    
    // Read the scraped data
    const fundsDataPath = path.join(__dirname, 'scraper/moneycontrol_mutual_funds.json');
    const fundsData = JSON.parse(fs.readFileSync(fundsDataPath, 'utf8'));
    
    console.log(`📊 Found ${fundsData.length} funds to load`);
    
    // Clear existing funds
    await MutualFund.deleteMany({});
    console.log('🧹 Cleared existing funds');
    
    // Load new funds
    let loadedCount = 0;
    let errorCount = 0;
    
    for (const fundData of fundsData) {
      try {
        const fund = new MutualFund({
          name: fundData.name,
          fundHouse: fundData.fundHouse,
          category: fundData.category,
          rawCategory: fundData.rawCategory,
          nav: fundData.nav,
          returns: fundData.returns,
          aum: fundData.aum,
          expenseRatio: fundData.expenseRatio,
          riskLevel: fundData.riskLevel,
          fundType: fundData.fundType,
          taxBenefit: fundData.taxBenefit,
          lastUpdated: new Date(fundData.lastUpdated),
          source: fundData.source,
          isActive: true
        });
        
        await fund.save();
        loadedCount++;
        console.log(`✅ Loaded: ${fundData.name}`);
        
      } catch (error) {
        console.error(`❌ Error loading fund ${fundData.name}:`, error.message);
        errorCount++;
      }
    }
    
    console.log(`\n📊 Loading Summary:`);
    console.log(`✅ Successfully loaded: ${loadedCount} funds`);
    console.log(`❌ Errors: ${errorCount} funds`);
    console.log(`📈 Total in database: ${loadedCount} funds`);
    
    // Verify the data
    const totalFunds = await MutualFund.countDocuments({ isActive: true });
    console.log(`🔍 Verification: ${totalFunds} funds found in database`);
    
    // Show sample data
    const sampleFunds = await MutualFund.find({ isActive: true }).limit(3);
    console.log('\n📋 Sample funds in database:');
    sampleFunds.forEach((fund, index) => {
      console.log(`${index + 1}. ${fund.name} - ${fund.category} - NAV: ${fund.nav}`);
    });
    
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    console.log('🎉 Fund loading completed successfully!');
    
  } catch (error) {
    console.error('❌ Error loading funds:', error);
    process.exit(1);
  }
}

// Run the function
loadFundsIntoDatabase();
