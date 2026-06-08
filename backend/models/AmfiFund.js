const mongoose = require('mongoose');

const amfiFundSchema = new mongoose.Schema({
  schemeCode: { 
    type: String, 
    required: true,
    unique: true,
    index: true
  },
  isin: { type: String, default: '-' },
  isinReinvestment: { type: String, default: '-' },
  schemeName: { type: String, required: true },
  nav: { type: Number, required: true },
  date: { type: String, required: true },
  fundHouse: { type: String, required: true, index: true },
  category: { type: String, required: true, index: true },
}, { timestamps: true });

// Text index for fast searching layout
amfiFundSchema.index({ schemeName: 'text', fundHouse: 'text', category: 'text', schemeCode: 'text' });

module.exports = mongoose.model('AmfiFund', amfiFundSchema);
