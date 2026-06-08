const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  fundId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Fund',
    required: true
  },
  alertType: {
    type: String,
    enum: ['UNDERPERFORMING', 'HIGH_EXPENSE', 'BETTER_ALTERNATIVE', 'RISK_INCREASE', 'NAV_DECLINE'],
    required: true
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  severity: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Critical'],
    default: 'Medium'
  },
  isRead: {
    type: Boolean,
    default: false
  },
  actionRequired: {
    type: Boolean,
    default: false
  },
  suggestedAction: {
    type: String
  },
  alternativeFundId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Fund'
  },
  metadata: {
    currentValue: Number,
    benchmarkValue: Number,
    percentageDifference: Number,
    previousValue: Number
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
  }
}, {
  timestamps: true
});

// Index for better query performance
alertSchema.index({ fundId: 1, isRead: 1 });
alertSchema.index({ createdAt: -1 });
alertSchema.index({ severity: 1, isRead: 1 });

// TTL index to automatically expire old alerts
alertSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Alert', alertSchema);
