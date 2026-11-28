const mongoose = require('mongoose');

const rewardSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    pointsRequired: { type: Number, default: 100, min: 0 },
    discountType: {
      type: String,
      enum: ['percentage', 'fixed', 'free_item'],
      default: 'percentage',
    },
    discountValue: { type: Number, default: 10 },
    code: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Reward', rewardSchema);
