const mongoose = require('mongoose');

const providerSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  providerName: { type: String, required: true },
  providerCode: String,
  serviceId: String,
  category: String,
  areasServed: [String],
  ratingAvg: { type: Number, default: 0 },
  yearsExperience: { type: Number, default: 0 },
  documents: [{ name: String, url: String }],
  verificationStatus: { type: String, enum: ['Pending', 'Verified', 'Rejected'], default: 'Pending' },
}, { timestamps: true });

module.exports = mongoose.model('ProviderProfile', providerSchema);
