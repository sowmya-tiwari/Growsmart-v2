require('dotenv').config();
const mongoose = require('mongoose');
const MutualFund = require('./models/MutualFund');
const amfiService = require('./services/amfiService');

async function fixDb() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    await MutualFund.deleteMany({});
    
    const amfiFunds = await amfiService.fetchAMFINavData();
    console.log('Inserting', amfiFunds.length, 'funds...');
    
    try {
      const insertResult = await MutualFund.insertMany(amfiFunds, { ordered: false });
      console.log(`✅ Successfully inserted ${insertResult.length} funds into DB.`);
    } catch (insertError) {
      if (insertError.code === 11000 || insertError.name === 'BulkWriteError') {
        const insertedCount = insertError.insertedDocs ? insertError.insertedDocs.length : 0;
        console.log(`✅ Inserted ${insertedCount} funds. Skipped duplicates.`);
      } else {
        throw insertError;
      }
    }

    console.log('🎉 DB Fix Complete!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error fixing DB:', error);
    process.exit(1);
  }
}
fixDb();
