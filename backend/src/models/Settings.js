const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      unique: true,
      index: true,
    },
    restaurantOpen: { type: Boolean, default: true },
    allowSplitBill: { type: Boolean, default: true },
    tipOptions: { type: [Number], default: [10, 15, 20] },
    enableRewards: { type: Boolean, default: true },
    enableGames: { type: Boolean, default: true },
    autoSendToKitchen: { type: Boolean, default: false },
    receiptFooter: { type: String, default: 'Thank you for dining with us!' },
    primaryColor: { type: String, default: '#ea580c' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
