const mongoose = require('mongoose');

const needSchema = new mongoose.Schema(
  {
    ngo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    category: {
      type: String,
      enum: ['Food', 'Clothes', 'Books', 'Medicine', 'Furniture', 'Electronics', 'Money', 'Other'],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    quantityRequired: {
      value: { type: Number, required: true, min: 1 },
      unit: { type: String, default: 'units' },
    },
    quantityFulfilled: {
      value: { type: Number, default: 0 },
    },
    priority: {
      type: String,
      enum: ['Critical', 'High', 'Medium', 'Low'],
      default: 'Medium',
    },
    deadline: {
      type: Date,
      required: true,
    },
    location: {
      city: { type: String, required: true },
      state: { type: String, required: true },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number },
      },
    },
    status: {
      type: String,
      enum: ['Open', 'Partially Fulfilled', 'Fulfilled', 'Expired', 'Cancelled'],
      default: 'Open',
    },
  },
  { timestamps: true }
);

needSchema.index({ category: 1, 'location.city': 1, status: 1, priority: 1 });

module.exports = mongoose.model('Need', needSchema);
