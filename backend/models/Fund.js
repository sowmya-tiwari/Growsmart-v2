const mongoose = require('mongoose');

const fundSchema = new mongoose.Schema({
  fundName: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Equity', 'Debt', 'Hybrid', 'ELSS', 'Index', 'Liquid']
  },
  navHistory: [{
    date: Date,
    nav: Number
  }],
  returns: {
    oneYear: {
      type: Number,
      default: 0
    },
    threeYear: {
      type: Number,
      default: 0
    },
    fiveYear: {
      type: Number,
      default: 0
    },
    sinceInception: {
      type: Number,
      default: 0
    }
  },
  expenseRatio: {
    type: Number,
    required: true,
    min: 0
  },
  riskMetrics: {
    standardDeviation: {
      type: Number,
      default: 0
    },
    beta: {
      type: Number,
      default: 0
    },
    sharpeRatio: {
      type: Number,
      default: 0
    },
    alpha: {
      type: Number,
      default: 0
    }
  },
  aum: {
    type: Number,
    required: true
  },
  fundHouse: {
    type: String,
    required: true
  },
  benchmark: {
    type: String,
    required: true
  },
  riskLevel: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    required: true
  },
  compositeScore: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for better search performance
fundSchema.index({ fundName: 'text', category: 1, riskLevel: 1 });
fundSchema.index({ compositeScore: -1 });

// Method to calculate composite score
fundSchema.methods.calculateCompositeScore = function() {
  const weights = {
    returns: 0.4,
    sharpe: 0.3,
    risk: 0.2,
    expense: 0.1
  };
  
  const returnScore = (this.returns.fiveYear || 0) * weights.returns;
  const sharpeScore = (this.riskMetrics.sharpeRatio || 0) * weights.sharpe;
  const riskPenalty = (this.riskMetrics.standardDeviation || 0) * weights.risk;
  const expensePenalty = (this.expenseRatio || 0) * weights.expense;
  
  this.compositeScore = returnScore + sharpeScore - riskPenalty - expensePenalty;
  return this.compositeScore;
};

// Pre-save middleware to update composite score
fundSchema.pre('save', function(next) {
  this.calculateCompositeScore();
  this.lastUpdated = new Date();
  next();
});

module.exports = mongoose.model('Fund', fundSchema);
