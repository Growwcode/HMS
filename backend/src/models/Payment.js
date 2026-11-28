const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    tableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Table',
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    tip: { type: Number, default: 0, min: 0 },
    splitCount: { type: Number, default: 1, min: 1 },
    method: {
      type: String,
      enum: ['card', 'cash', 'upi', 'online'],
      default: 'card',
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'refunded'],
      default: 'completed',
    },
    customerEmail: { type: String, default: '' },
    receiptSent: { type: Boolean, default: false },
    paidAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);
