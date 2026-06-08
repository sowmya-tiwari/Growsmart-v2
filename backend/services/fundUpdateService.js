let cron;
let logger;

try {
  cron = require('node-cron');
} catch (error) {
  console.warn('⚠️ node-cron not installed. Scheduled tasks will be disabled.');
}

try {
  logger = require('./logger');
} catch (error) {
  console.warn('⚠️ logger not available. Using console.log instead.');
  logger = {
    info: console.log,
    warn: console.warn,
    error: console.error
  };
}

const MutualFund = require('../models/MutualFund');
const { spawn } = require('child_process');
const path = require('path');
const realtimeService = require('./realtimeService'); // Import realtimeService to broadcast actual updates

class FundUpdateService {
  constructor() {
    this.isUpdating = false;
    this.lastUpdateTime = null;
    this.updateHistory = [];
    this.maxHistoryItems = 50;
  }

  // Initialize scheduled tasks
  initializeScheduledTasks() {
    if (!cron) {
      logger.warn('⚠️ node-cron not available. Scheduled tasks disabled.');
      logger.info('💡 To enable scheduled tasks, run: npm install node-cron');
      return;
    }

    logger.info('🕐 Initializing scheduled fund update tasks...');

    // Update funds daily at 5:30 PM (after market close)
    cron.schedule('30 17 * * 1-5', async () => {
      await this.updateFunds('scheduled-daily');
    });

    // Clean up old data weekly (Sunday at 2 AM)
    cron.schedule('0 2 * * 0', async () => {
      await this.cleanupOldData();
    });

    // Health check every 5 minutes
    cron.schedule('*/5 * * * *', async () => {
      await this.healthCheck();
    });

    logger.info('✅ Scheduled tasks initialized successfully');
  }

  // Manual fund update
  async updateFunds(trigger = 'manual') {
    if (this.isUpdating) {
      logger.warn('⚠️ Fund update already in progress, skipping...');
      return {
        success: false,
        message: 'Update already in progress',
        status: 'skipped'
      };
    }

    this.isUpdating = true;
    const startTime = new Date();
    
    try {
      logger.info(`🔄 Starting fund update (trigger: ${trigger})...`);

      // Run Python scraper
      const scrapedData = await this.runScraper();
      
      if (!scrapedData || scrapedData.length === 0) {
        throw new Error('No data received from scraper');
      }

      // Update database
      const updateResult = await this.updateDatabase(scrapedData);
      
      // Trigger a real-time broadcast of the newly fetched data
      try {
        await realtimeService.broadcastRealFundUpdates();
        logger.info('📡 Successfully broadcasted synchronized mutual fund live data');
      } catch (broadcastError) {
        logger.error(`Failed to broadcast real-time data: ${broadcastError.message}`);
      }
      
      // Record update history
      this.recordUpdate(trigger, true, updateResult, startTime);

      logger.info(`✅ Fund update completed successfully`);
      
      return {
        success: true,
        message: 'Funds updated successfully',
        trigger,
        ...updateResult,
        duration: Date.now() - startTime.getTime()
      };

    } catch (error) {
      logger.error(`❌ Fund update failed: ${error.message}`);
      
      // Record failed update
      this.recordUpdate(trigger, false, { error: error.message }, startTime);
      
      return {
        success: false,
        message: 'Fund update failed',
        trigger,
        error: error.message,
        duration: Date.now() - startTime.getTime()
      };

    } finally {
      this.isUpdating = false;
      this.lastUpdateTime = new Date();
    }
  }

  // Run Python scraper
  async runScraper() {
    return new Promise((resolve, reject) => {
      const scraperPath = path.join(__dirname, '../scraper/mutual_fund_scraper.py');
      
      const pythonProcess = spawn('python', [scraperPath], {
        cwd: path.join(__dirname, '../scraper'),
        stdio: 'pipe',
        timeout: 300000 // 5 minutes timeout
      });

      let data = '';
      let errorOutput = '';

      pythonProcess.stdout.on('data', (chunk) => {
        data += chunk.toString();
      });

      pythonProcess.stderr.on('data', (chunk) => {
        errorOutput += chunk.toString();
      });

      pythonProcess.on('close', (code) => {
        if (code !== 0) {
          logger.error(`Scraper process exited with code ${code}: ${errorOutput}`);
          reject(new Error(`Scraper failed: ${errorOutput}`));
          return;
        }

        try {
          const scrapedFunds = JSON.parse(data);
          logger.info(`📊 Scraper returned ${scrapedFunds.length} funds`);
          resolve(scrapedFunds);
        } catch (parseError) {
          logger.error(`Failed to parse scraper output: ${parseError.message}`);
          reject(new Error(`Failed to parse scraper data: ${parseError.message}`));
        }
      });

      pythonProcess.on('error', (error) => {
        logger.error(`Python process error: ${error.message}`);
        reject(error);
      });

      // Handle timeout
      pythonProcess.on('timeout', () => {
        pythonProcess.kill();
        reject(new Error('Scraper process timed out'));
      });
    });
  }

  // Update database with scraped data
  async updateDatabase(scrapedFunds) {
    let updatedCount = 0;
    let newCount = 0;
    let errorCount = 0;
    const errors = [];

    for (const fundData of scrapedFunds) {
      try {
        // Check if fund exists by name (case-insensitive)
        const existingFund = await MutualFund.findOne({ 
          name: new RegExp(`^${fundData.name}$`, 'i'),
          isActive: true 
        });

        if (existingFund) {
          // Update existing fund
          const updateData = {
            nav: fundData.nav,
            returns: fundData.returns,
            lastUpdated: new Date(fundData.lastUpdated),
            source: fundData.source
          };

          // Update previous NAV if current NAV is different
          if (existingFund.nav !== fundData.nav) {
            updateData.previousNav = existingFund.nav;
          }

          await MutualFund.updateOne(
            { _id: existingFund._id },
            { $set: updateData }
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
        errorCount++;
        errors.push({
          fund: fundData.name,
          error: error.message
        });
        logger.error(`Error processing fund ${fundData.name}: ${error.message}`);
      }
    }

    // Update fund statistics
    await this.updateFundStatistics();

    return {
      totalScraped: scrapedFunds.length,
      updated: updatedCount,
      new: newCount,
      errors: errorCount,
      errorDetails: errors.slice(0, 10) // Limit error details
    };
  }

  // Update fund statistics and derived fields
  async updateFundStatistics() {
    try {
      logger.info('📈 Updating fund statistics...');

      // Update risk levels for all funds
      await MutualFund.updateMany(
        { isActive: true },
        [
          {
            $set: {
              riskLevel: {
                $switch: {
                  branches: [
                    { case: { $eq: ['$category', 'Debt'] }, then: 'Low' },
                    { case: { $eq: ['$category', 'Liquid'] }, then: 'Low' },
                    { case: { $eq: ['$category', 'Small Cap'] }, then: 'High' },
                    { case: { $eq: ['$category', 'Sectoral/Thematic'] }, then: 'High' },
                    { case: { $gt: [{ $ifNull: ['$returns.1y', 0] }, 20] }, then: 'High' },
                    { case: { $gt: [{ $ifNull: ['$returns.1y', 0] }, 10] }, then: 'Medium' }
                  ],
                  default: 'Low'
                }
              }
            }
          }
        ]
      );

      logger.info('✅ Fund statistics updated successfully');
    } catch (error) {
      logger.error(`Error updating fund statistics: ${error.message}`);
    }
  }

  // Clean up old inactive funds
  async cleanupOldData() {
    try {
      logger.info('🧹 Starting cleanup of old data...');

      // Mark funds as inactive if not updated in last 30 days
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      
      const inactiveResult = await MutualFund.updateMany(
        { 
          lastUpdated: { $lt: thirtyDaysAgo },
          isActive: true 
        },
        { isActive: false }
      );

      // Delete funds that have been inactive for more than 90 days
      const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
      
      const deleteResult = await MutualFund.deleteMany({
        lastUpdated: { $lt: ninetyDaysAgo },
        isActive: false
      });

      logger.info(`✅ Cleanup completed: ${inactiveResult.modifiedCount} marked inactive, ${deleteResult.deletedCount} deleted`);

    } catch (error) {
      logger.error(`Error during cleanup: ${error.message}`);
    }
  }

  // Health check
  async healthCheck() {
    try {
      const stats = await Promise.all([
        MutualFund.countDocuments({ isActive: true }),
        MutualFund.countDocuments({ isActive: false }),
        MutualFund.findOne({ isActive: true }).sort({ lastUpdated: -1 })
      ]);

      const [activeCount, inactiveCount, latestFund] = stats;

      logger.info(`💓 Health check: ${activeCount} active funds, ${inactiveCount} inactive funds`);
      
      if (latestFund) {
        const timeSinceLastUpdate = Date.now() - latestFund.lastUpdated.getTime();
        const hoursSinceLastUpdate = timeSinceLastUpdate / (1000 * 60 * 60);
        
        if (hoursSinceLastUpdate > 24) {
          logger.warn(`⚠️ Data is stale: last update ${hoursSinceLastUpdate.toFixed(1)} hours ago`);
        }
      }

    } catch (error) {
      logger.error(`Health check failed: ${error.message}`);
    }
  }

  // Record update history
  recordUpdate(trigger, success, result, startTime) {
    const historyItem = {
      timestamp: startTime,
      trigger,
      success,
      duration: Date.now() - startTime.getTime(),
      result
    };

    this.updateHistory.unshift(historyItem);
    
    // Keep only recent history
    if (this.updateHistory.length > this.maxHistoryItems) {
      this.updateHistory = this.updateHistory.slice(0, this.maxHistoryItems);
    }
  }

  // Get update status
  getStatus() {
    return {
      isUpdating: this.isUpdating,
      lastUpdateTime: this.lastUpdateTime,
      updateHistory: this.updateHistory.slice(0, 10), // Return last 10 updates
      nextScheduledUpdate: this.getNextScheduledUpdate()
    };
  }

  // Get next scheduled update time
  getNextScheduledUpdate() {
    const now = new Date();
    
    // Next hourly update
    const nextHour = new Date(now);
    nextHour.setMinutes(0, 0, 0);
    nextHour.setHours(nextHour.getHours() + 1);
    
    return nextHour;
  }

  // Force update specific fund
  async updateSpecificFund(fundId) {
    try {
      const fund = await MutualFund.findById(fundId);
      
      if (!fund) {
        throw new Error('Fund not found');
      }

      // For now, just update the last updated timestamp
      // In a real implementation, you might want to scrape specific fund data
      fund.lastUpdated = new Date();
      await fund.save();

      logger.info(`✅ Updated specific fund: ${fund.name}`);
      
      return {
        success: true,
        message: 'Fund updated successfully',
        fund: fund.toAPIResponse()
      };

    } catch (error) {
      logger.error(`Error updating specific fund: ${error.message}`);
      
      return {
        success: false,
        message: 'Failed to update fund',
        error: error.message
      };
    }
  }
}

// Create singleton instance
const fundUpdateService = new FundUpdateService();

module.exports = fundUpdateService;
