const mongoose = require('mongoose');
const beneficiaryAllocationSchema = new mongoose.Schema(
  {
    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donation',
      required: true,
    },
    ngo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    beneficiary: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Beneficiary',
      required: true,
    },
    scoreBreakdown: {
      urgencyScore: { type: Number, default: 0 },
      incomeVulnerabilityScore: { type: Number, default: 0 },
      requestAgeScore: { type: Number, default: 0 },
      locationScore: { type: Number, default: 0 },
      previousAssistanceScore: { type: Number, default: 0 },
      totalScore: { type: Number, required: true },
    },
    consideredBeneficiaries: [
      {
        beneficiary: { type: mongoose.Schema.Types.ObjectId, ref: 'Beneficiary' },
        totalScore: { type: Number },
      },
    ],

    status: {
      type: String,
      enum: ['Allocated', 'DeliveryConfirmed', 'Cancelled'],
      default: 'Allocated',
    },

    deliveryConfirmedAt: { type: Date },
    deliveryConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('BeneficiaryAllocation', beneficiaryAllocationSchema);
