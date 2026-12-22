
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    registrationId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },

    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 120,
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
      index: true,
    },

    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 8,
      select: false,
    },

    role: {
      type: String,
      enum: ['donor', 'ngo', 'admin'],
      required: true,
      index: true,
    },

    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Enter a valid Indian phone number'],
      index: true,
    },

    location: {
      city: { type: String, required: true, trim: true },
      state: { type: String, required: true, trim: true },
      address: { type: String, trim: true },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number },
      },
    },

    identityDocuments: {
      identityProof: {
        documentType: {
          type: String,
          enum: [
            'Aadhaar',
            'Voter ID',
            'Passport',
            'Driving Licence',
            'PAN',
            'Other',
            'Not Provided',
          ],
          default: 'Not Provided',
        },
        documentNumberMasked: { type: String, trim: true },
        documentUrl: { type: String, trim: true },
        verified: { type: Boolean, default: false },
      },

      addressProof: {
        documentType: {
          type: String,
          enum: [
            'Aadhaar',
            'Electricity Bill',
            'Rental Agreement',
            'Bank Passbook',
            'Other',
            'Not Provided',
          ],
          default: 'Not Provided',
        },
        documentUrl: { type: String, trim: true },
        verified: { type: Boolean, default: false },
      },
    },

    ngoDetails: {
      registrationNumber: { type: String, trim: true },

      organizationType: {
        type: String,
        enum: [
          'Charitable Trust',
          'Foundation',
          'Educational Institution',
          'Healthcare',
          'Food Bank',
          'Shelter Home',
          'Old Age Home',
          'Orphanage',
          'Women Welfare',
          'Child Welfare',
          'Disability Support',
          'Disaster Relief',
          'Animal Welfare',
          'Environmental',
          'Community Development',
          'Blood Bank',
          'Other',
        ],
        required: function () {
          return this.role === 'ngo';
        },
      },

      website: { type: String, trim: true },
      description: { type: String, trim: true, maxlength: 1000 },

      proofDocumentUrl: { type: String, trim: true },
      registrationCertificateUrl: { type: String, trim: true },
      taxExemptionCertificateUrl: { type: String, trim: true },
      bankProofUrl: { type: String, trim: true },

      documentVerification: {
        registrationCertificateVerified: { type: Boolean, default: false },
        taxCertificateVerified: { type: Boolean, default: false },
        bankProofVerified: { type: Boolean, default: false },
        verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        verifiedAt: { type: Date },
      },
    },

    isVerified: {
      type: Boolean,
      default: function () {
        return this.role !== 'ngo';
      },
      index: true,
    },

    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'manual_review'],
      default: function () {
        return this.role === 'ngo' ? 'pending' : 'approved';
      },
      index: true,
    },

    verificationStage: {
      type: String,
      enum: [
        'Not Required',
        'Pending Documents',
        'Documents Uploaded',
        'Document Verified',
        'Admin Review',
        'Approved',
        'Rejected',
        'Manual Review',
      ],
      default: function () {
        return this.role === 'ngo' ? 'Pending Documents' : 'Not Required';
      },
    },

    rejectionReason: { type: String, trim: true },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },

    fraud: {
      riskScore: { type: Number, default: 0, min: 0, max: 100 },

      riskLevel: {
        type: String,
        enum: ['Low', 'Medium', 'High', 'Critical'],
        default: 'Low',
      },

      fraudFlags: [{ type: String, trim: true }],

      duplicatePhone: { type: Boolean, default: false },
      duplicateEmail: { type: Boolean, default: false },
      suspiciousDonationPattern: { type: Boolean, default: false },
      missingDocuments: { type: Boolean, default: false },

      requiresManualReview: {
        type: Boolean,
        default: false,
      },

      isBlockedForFraud: { type: Boolean, default: false },

      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      reviewedAt: { type: Date },
      lastCheckedAt: { type: Date },
    },

    stats: {
      totalDonations: { type: Number, default: 0 },
      totalNeedsPosted: { type: Number, default: 0 },
      totalFulfilled: { type: Number, default: 0 },
      totalCancelledDonations: { type: Number, default: 0 },
      totalRejectedBeneficiaries: { type: Number, default: 0 },
      pendingDeliveries: { type: Number, default: 0 },
      impactScore: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

// Automatically calculate fraud risk level and hash passwords
userSchema.pre('save', async function () {
  if (this.fraud) {
    const score = this.fraud.riskScore || 0;

    if (score >= 75) this.fraud.riskLevel = 'Critical';
    else if (score >= 50) this.fraud.riskLevel = 'High';
    else if (score >= 25) this.fraud.riskLevel = 'Medium';
    else this.fraud.riskLevel = 'Low';
  }

  if (!this.isModified('password')) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare entered password with hashed password
userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

// Remove password from JSON responses
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

// Database indexes
userSchema.index({ role: 1, verificationStatus: 1 });
userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ 'fraud.riskScore': -1 });
userSchema.index({ 'fraud.requiresManualReview': 1 });

module.exports = mongoose.model('User', userSchema);
