const mongoose = require('mongoose');

const historySchema = new mongoose.Schema({
  status: { type: String, required: true },
  changedAt: { type: Date, default: Date.now },
  note: String,
}, { _id: false });

const bookingSchema = new mongoose.Schema({
  trackingNumber: { type: String, unique: true, required: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  providerProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'ProviderProfile' },
  serviceId: String,
  serviceName: String,
  category: String,
  area: String,
  scheduledFor: Date,
  quotedPrice: Number,
  status: { type: String, enum: ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'], default: 'Requested' },
  statusHistory: { type: [historySchema], default: [] },
  payment: { type: String, enum: ['Wallet', 'Card', 'Cash', 'Pending'], default: 'Pending' },
  paymentIdempotencyKey: String,
  receiptPaid: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);
