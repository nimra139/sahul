const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['Customer', 'Provider', 'Admin'], default: 'Customer' },
  phone: String,
  area: String,
  walletBalance: { type: Number, default: 5000 },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
