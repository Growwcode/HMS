const mongoose = require('mongoose');

const gameSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['spin_wheel', 'trivia', 'scratch_card'],
      default: 'spin_wheel',
    },
    description: { type: String, default: '' },
    prizes: [
      {
        label: { type: String, required: true },
        discountCode: { type: String, default: '' },
        probability: { type: Number, default: 10 },
      },
    ],
    questions: [
      {
        question: { type: String },
        options: [{ type: String }],
        correctIndex: { type: Number, default: 0 },
      },
    ],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Game', gameSchema);
