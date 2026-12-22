const mongoose = require('mongoose');

const trackingSchema = new mongoose.Schema(
  {
    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donation',
      required: true,
    },
    trackingId: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: [
        'Submitted',
        'Verified',
        'Matched',
        'Scheduled',
        'In Transit',
        'Delivered',
        'Acknowledged',
        'Cancelled',
      ],
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    note: {
      type: String,
    },
    location: {
      city: { type: String },
    },
  },
  { timestamps: true }
);

trackingSchema.index({ donation: 1, createdAt: 1 });

module.exports = mongoose.model('Tracking', trackingSchema);
