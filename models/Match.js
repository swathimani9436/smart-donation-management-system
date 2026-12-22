const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema(
  {
    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donation',
      required: true,
    },
    need: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Need',
      required: true,
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ngo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Explainable scoring breakdown - great talking point in interviews
    scoreBreakdown: {
      categoryScore: { type: Number, default: 0 },
      locationScore: { type: Number, default: 0 },
      priorityScore: { type: Number, default: 0 },
      quantityScore: { type: Number, default: 0 },
      deadlineScore: { type: Number, default: 0 },
      totalScore: { type: Number, required: true },
    },

    status: {
      type: String,
      enum: ['Suggested', 'Accepted', 'Rejected', 'Completed'],
      default: 'Suggested',
    },

    rejectionReason: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Match', matchSchema);
