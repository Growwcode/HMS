const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
    name: { type: String, required: true },
    size: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    notes: { type: String, default: '' },
    station: {
      type: String,
      enum: ['kitchen', 'bar', 'dessert', 'grill', 'general'],
      default: 'kitchen',
    },
    itemStatus: {
      type: String,
      enum: ['new', 'preparing', 'ready', 'served'],
      default: 'new',
    },
  },
  { _id: true }
);

const orderSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    tableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Table',
      required: true,
      index: true,
    },
    tableNumber: { type: String, required: true },
    orderNumber: { type: String, required: true },
    sessionId: { type: String, default: '' },
    source: {
      type: String,
      enum: ['qr', 'waiter'],
      default: 'qr',
    },
    status: {
      type: String,
      enum: [
        'pending_waiter',
        'sent_to_kitchen',
        'preparing',
        'ready',
        'served',
        'completed',
        'cancelled',
      ],
      default: 'pending_waiter',
      index: true,
    },
    items: [orderItemSchema],
    subtotal: { type: Number, required: true, default: 0 },
    discount: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    tip: { type: Number, default: 0 },
    total: { type: Number, required: true, default: 0 },
    dealCode: { type: String, default: '' },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'partial', 'paid'],
      default: 'unpaid',
    },
    paidAmount: { type: Number, default: 0 },
    customerNotes: { type: String, default: '' },
    waiterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    placedAt: { type: Date, default: Date.now },
    kitchenSentAt: { type: Date, default: null },
    readyAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
