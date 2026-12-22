const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    type: {
      type: String,
      enum: [
        'Registration',
        'NGOVerified',
        'NGORejected',
        'MatchFound',
        'StatusUpdate',
        'DeadlineReminder',
        'NeedPosted',
        'NeedUpdated',
        'BeneficiaryRegistered',
        'BeneficiaryVerified',
        'BeneficiaryRejected',
        'AllocationUpdate',
        'DeliveryUpdate',
      ],
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    relatedDonation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donation',
    },

    relatedNeed: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Need',
    },

    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);