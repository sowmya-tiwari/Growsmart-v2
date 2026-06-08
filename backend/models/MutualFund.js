const mongoose = require('mongoose');

const mutualFundSchema = new mongoose.Schema({
  // Basic fund information
  name: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  
  // Fund house (AMC)
  fundHouse: {
    type: String,
    trim: true,
    index: true
  },
  
  // Standardized category
  category: {
    type: String,
    required: true,
    index: true
  },
  
  // Raw category from source
  rawCategory: {
    type: String,
    trim: true
  },
  
  // NAV information
  nav: {
    type: Number,
    required: true,
    min: 0
  },
  
  previousNav: {
    type: Number,
    min: 0
  },
  
  // Returns data
  returns: {
    '1y': {
      type: Number,
      min: -100,
      max: 100
    },
    '3y': {
      type: Number, 
      min: -100,
      max: 100
    },
    '5y': {
      type: Number,
      min: -100,
      max: 100
    },
    'inception': {
      type: Number,
      min: -100,
      max: 100
    }
  },
  
  // Risk level (calculated from returns and volatility)
  riskLevel: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium'
  },
  
  // Fund metrics
  aum: {
    type: Number,
    min: 0
  },
  
  expenseRatio: {
    type: Number,
    min: 0,
    max: 100
  },
  
  // Fund code and identifiers
  fundCode: {
    type: String,
    trim: true,
    unique: true,
    sparse: true
  },
  
  isin: {
    type: String,
    trim: true,
    unique: true,
    sparse: true
  },
  
  // Market cap classification
  marketCap: {
    type: String,
    enum: ['Large Cap', 'Mid Cap', 'Small Cap', 'Multi Cap', 'Flexi Cap']
  },
  
  // Additional metadata
  source: {
    type: String,
    enum: ['Moneycontrol', 'AMFI', 'Sample', 'Manual'],
    default: 'Sample'
  },
  
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  
  // Fund launch date
  inceptionDate: {
    type: Date
  },
  
  // Fund type
  fundType: {
    type: String,
    default: 'Equity'
  },
  
  // Tax benefits
  taxBenefit: {
    type: Boolean,
    default: false
  },
  
  // Minimum investment
  minInvestment: {
    type: Number,
    min: 0
  },
  
  // Additional fields for enhanced functionality
  tags: [{
    type: String,
    trim: true
  }],
  
  // Performance metrics
  sharpeRatio: {
    type: Number
  },
  
  sortinoRatio: {
    type: Number
  },
  
  standardDeviation: {
    type: Number,
    min: 0
  },
  
  // Fund manager information
  fundManager: {
    type: String,
    trim: true
  },
  
  // Benchmark
  benchmark: {
    type: String,
    trim: true
  },
  
  // Active/inactive status
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Rating (1-5 stars)
  rating: {
    type: Number,
    min: 1,
    max: 5
  },
  
  // Description
  description: {
    type: String,
    trim: true
  },
  
  // Investment objective
  objective: {
    type: String,
    trim: true
  }
}, {
  timestamps: true,
  collection: 'mutualfunds'
});

// Indexes for better query performance
mutualFundSchema.index({ name: 1, category: 1 });
mutualFundSchema.index({ category: 1, 'returns.1y': -1 });
mutualFundSchema.index({ fundHouse: 1, category: 1 });
mutualFundSchema.index({ lastUpdated: -1 });
mutualFundSchema.index({ nav: 1 });
mutualFundSchema.index({ aum: -1 });

// Virtual for price change (if previousNav exists)
mutualFundSchema.virtual('change').get(function() {
  if (this.previousNav && this.nav) {
    return this.nav - this.previousNav;
  }
  return 0;
});

// Virtual for percentage change
mutualFundSchema.virtual('changePercent').get(function() {
  if (this.previousNav && this.nav) {
    return ((this.nav - this.previousNav) / this.previousNav * 100);
  }
  return 0;
});

// Method to calculate risk level based on returns
mutualFundSchema.methods.calculateRiskLevel = function() {
  const returns1y = this.returns['1y'];
  const returns3y = this.returns['3y'];
  
  if (!returns1y && !returns3y) {
    return 'Medium';
  }
  
  const avgReturn = (returns1y || 0 + returns3y || 0) / 2;
  
  if (this.category === 'Debt' || this.category === 'Liquid') {
    return 'Low';
  } else if (this.category === 'Small Cap' || this.category === 'Sectoral/Thematic') {
    return 'High';
  } else if (avgReturn > 20) {
    return 'High';
  } else if (avgReturn > 10) {
    return 'Medium';
  } else {
    return 'Low';
  }
};

// Pre-save middleware to calculate risk level
mutualFundSchema.pre('save', function(next) {
  this.riskLevel = this.calculateRiskLevel();
  next();
});

// Static method to get categories summary
mutualFundSchema.statics.getCategoriesSummary = async function() {
  const pipeline = [
    {
      $match: { isActive: true }
    },
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
        avgReturn1y: { $avg: '$returns.1y' },
        avgReturn3y: { $avg: '$returns.3y' },
        totalAUM: { $sum: '$aum' }
      }
    },
    {
      $sort: { count: -1 }
    }
  ];
  
  return await this.aggregate(pipeline);
};

// Static method to get top performers
mutualFundSchema.statics.getTopPerformers = async function(category = null, limit = 10) {
  const match = category ? { category, isActive: true } : { isActive: true };
  
  return await this.find(match)
    .sort({ 'returns.1y': -1 })
    .limit(limit)
    .select('name category nav returns fundHouse riskLevel lastUpdated');
};

// Static method to search funds
mutualFundSchema.statics.searchFunds = async function(query, limit = 20) {
  const searchRegex = new RegExp(query, 'i');
  
  return await this.find({
    isActive: true,
    $or: [
      { name: searchRegex },
      { fundHouse: searchRegex },
      { category: searchRegex },
      { tags: searchRegex }
    ]
  })
  .limit(limit)
  .select('name category nav returns fundHouse riskLevel lastUpdated');
};

// Transform method for API responses
mutualFundSchema.methods.toAPIResponse = function() {
  const obj = this.toObject();
  
  // Add virtual fields
  obj.change = this.change;
  obj.changePercent = this.changePercent;
  
  // Remove sensitive or unnecessary fields
  delete obj.__v;
  delete obj.createdAt;
  delete obj.updatedAt;
  
  return obj;
};

const MutualFund = mongoose.model('MutualFund', mutualFundSchema);

module.exports = MutualFund;
