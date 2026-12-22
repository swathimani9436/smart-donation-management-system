const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema(
  {
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    category: {
      type: String,
      enum: [
        'Food',
        'Clothes',
        'Books',
        'Medicine',
        'Furniture',
        'Electronics',
        'Money',
        'Other',
      ],
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: [true, 'A short title is required'],
      trim: true,
      maxlength: 120,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    quantity: {
      value: {
        type: Number,
        required: true,
        min: 1,
      },
      unit: {
        type: String,
        required: true,
        trim: true,
        default: 'units',
      },
    },

    condition: {
      type: String,
      enum: ['New', 'Like New', 'Good', 'Fair', 'Used'],
      default: 'Good',
    },

    location: {
      city: {
        type: String,
        required: true,
        trim: true,
      },
      state: {
        type: String,
        required: true,
        trim: true,
      },
      address: {
        type: String,
        trim: true,
      },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number },
      },
    },

    pickupPreference: {
      type: String,
      enum: ['Pickup', 'Drop-off', 'Either'],
      default: 'Either',
    },

    expiryDate: {
      type: Date,
    },

    images: [
      {
        type: String,
        trim: true,
      },
    ],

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
      default: 'Submitted',
      index: true,
    },

    trackingId: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },

    qrCode: {
      type: String,
    },

    trackingUrl: {
      type: String,
    },

    matchedNeed: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Need',
      default: null,
    },

    matchedNGO: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    isAvailableForMatching: {
      type: Boolean,
      default: true,
      index: true,
    },

    donorAcknowledgedAt: {
      type: Date,
    },

    deliveredAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

donationSchema.index({ category: 1, 'location.city': 1, status: 1 });
donationSchema.index({ donor: 1, createdAt: -1 });
donationSchema.index({ matchedNGO: 1, status: 1 });

module.exports = mongoose.model('Donation', donationSchema);