const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    tableNumber: { type: String, required: true, trim: true },
    name: { type: String, default: '' },
    capacity: { type: Number, default: 4, min: 1 },
    floorArea: { type: String, default: 'Main Hall' },
    position: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
    },
    status: {
      type: String,
      enum: ['available', 'occupied', 'reserved', 'billing'],
      default: 'available',
    },
    qrToken: { type: String, required: true, unique: true },
    currentSessionId: { type: String, default: null },
  },
  { timestamps: true }
);

tableSchema.index({ restaurantId: 1, tableNumber: 1 }, { unique: true });

module.exports = mongoose.model('Table', tableSchema);
