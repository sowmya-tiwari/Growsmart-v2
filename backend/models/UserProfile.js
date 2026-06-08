const mongoose = require('mongoose');

const userProfileSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    unique: true
  },
  riskTolerance: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    required: true
  },
  investmentHorizon: {
    type: String,
    enum: ['Short', 'Medium', 'Long'],
    required: true
  },
  monthlyInvestment: {
    type: Number,
    required: true,
    min: 0
  },
  financialGoal: {
    type: String,
    required: true
  },
  age: {
    type: Number,
    min: 18,
    max: 100
  },
  annualIncome: {
    type: Number,
    min: 0
  },
  preferredCategories: [{
    type: String,
    enum: ['Equity', 'Debt', 'Hybrid', 'ELSS', 'Index', 'Liquid']
  }],
  watchlist: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Fund'
  }],
  portfolio: [{
    fundId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Fund',
      required: true
    },
    allocation: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    investedAmount: {
      type: Number,
      default: 0
    },
    currentValue: {
      type: Number,
      default: 0
    },
    startDate: {
      type: Date,
      default: Date.now
    }
  }],
  notifications: {
    email: {
      type: Boolean,
      default: true
    },
    push: {
      type: Boolean,
      default: true
    },
    alerts: {
      type: Boolean,
      default: true
    }
  },
  lastRecommendationDate: {
    type: Date
  },
  recommendationsHistory: [{
    date: {
      type: Date,
      default: Date.now
    },
    funds: [{
      fundId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Fund'
      },
      score: Number,
      reason: String
    }],
    portfolioAllocation: mongoose.Schema.Types.Mixed
  }]
}, {
  timestamps: true
});

// Index for better query performance
userProfileSchema.index({ userId: 1 });
userProfileSchema.index({ riskTolerance: 1, investmentHorizon: 1 });

module.exports = mongoose.model('UserProfile', userProfileSchema);
