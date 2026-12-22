
const mongoose = require('mongoose');
const generateSequenceId = require('../utils/generateSequenceId');

const beneficiarySchema = new mongoose.Schema(
  {
    beneficiaryId: {
      type: String,
      unique: true,
      index: true,
    },

    registeredByNGO: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    assignedVolunteer: {
      name: { type: String, trim: true },
      phone: { type: String, trim: true },
      notes: { type: String, trim: true },
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    age: {
      type: Number,
      min: 0,
      max: 120,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Enter a valid Indian phone number'],
      index: true,
    },

    address: {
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
      fullAddress: {
        type: String,
        trim: true,
      },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number },
      },
    },

    familySize: {
      type: Number,
      default: 1,
      min: 1,
    },

    incomeCategory: {
      type: String,
      enum: ['BPL', 'Low', 'Lower-Middle', 'Middle'],
      required: true,
      index: true,
    },

    needCategory: {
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

    urgencyLevel: {
      type: String,
      enum: ['Critical', 'High', 'Medium', 'Low'],
      default: 'Medium',
      index: true,
    },

    documents: {
      identityProof: {
        documentType: {
          type: String,
          enum: ['Aadhaar', 'Voter ID', 'Passport', 'Driving Licence', 'Other', 'Not Provided'],
          default: 'Not Provided',
        },
        documentNumberMasked: {
          type: String,
          trim: true,
        },
        documentUrl: {
          type: String,
          trim: true,
        },
        verified: {
          type: Boolean,
          default: false,
        },
      },

      incomeProof: {
        documentType: {
          type: String,
          enum: ['Income Certificate', 'BPL Card', 'Ration Card', 'Other', 'Not Provided'],
          default: 'Not Provided',
        },
        documentUrl: {
          type: String,
          trim: true,
        },
        verified: {
          type: Boolean,
          default: false,
        },
      },

      addressProof: {
        documentType: {
          type: String,
          enum: ['Aadhaar', 'Electricity Bill', 'Rental Agreement', 'Other', 'Not Provided'],
          default: 'Not Provided',
        },
        documentUrl: {
          type: String,
          trim: true,
        },
        verified: {
          type: Boolean,
          default: false,
        },
      },

      medicalProof: {
        documentType: {
          type: String,
          trim: true,
        },
        documentUrl: {
          type: String,
          trim: true,
        },
        verified: {
          type: Boolean,
          default: false,
        },
      },
    },

    proofDocumentUrl: {
      type: String,
      trim: true,
    },

    verificationStatus: {
      type: String,
      enum: ['Pending', 'Verified', 'Rejected'],
      default: 'Pending',
      index: true,
    },

    verificationStage: {
      type: String,
      enum: [
        'Pending',
        'Documents Uploaded',
        'Document Verified',
        'Field Visit Scheduled',
        'Field Visit Completed',
        'Admin Review',
        'Approved',
        'Rejected',
      ],
      default: 'Pending',
    },

    verificationNotes: {
      type: String,
      trim: true,
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },

    verifiedAt: {
      type: Date,
    },

    fraud: {
      riskScore: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },

      riskLevel: {
        type: String,
        enum: ['Low', 'Medium', 'High', 'Critical'],
        default: 'Low',
      },

      fraudFlags: [
        {
          type: String,
          trim: true,
        },
      ],

      duplicatePhone: {
        type: Boolean,
        default: false,
      },

      duplicateAddress: {
        type: Boolean,
        default: false,
      },

      duplicateIdentity: {
        type: Boolean,
        default: false,
      },

      requiresManualReview: {
        type: Boolean,
        default: false,
      },

      reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },

      reviewedAt: {
        type: Date,
      },
    },

    riskScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
      index: true,
    },

    riskLevel: {
      type: String,
      enum: ['Low Risk', 'Medium Risk', 'High Risk', 'Critical Risk'],
      default: 'Low Risk',
    },

    previousAssistanceCount: {
      type: Number,
      default: 0,
    },

    lastAssistanceDate: {
      type: Date,
    },

    status: {
      type: String,
      enum: ['Active', 'Fulfilled', 'Inactive'],
      default: 'Active',
      index: true,
    },

    timeline: [
      {
        status: {
          type: String,
          required: true,
        },
        note: {
          type: String,
          trim: true,
        },
        updatedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        updatedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  { timestamps: true }
);

beneficiarySchema.pre('save', async function () {
  if (this.isNew && !this.beneficiaryId) {
    this.beneficiaryId = await generateSequenceId('beneficiary', 'BEN');
  }

  const score = this.fraud?.riskScore ?? this.riskScore ?? 0;

  this.riskScore = score;

  if (score >= 75) {
    this.riskLevel = 'Critical Risk';
    this.fraud.riskLevel = 'Critical';
  } else if (score >= 50) {
    this.riskLevel = 'High Risk';
    this.fraud.riskLevel = 'High';
  } else if (score >= 25) {
    this.riskLevel = 'Medium Risk';
    this.fraud.riskLevel = 'Medium';
  } else {
    this.riskLevel = 'Low Risk';
    this.fraud.riskLevel = 'Low';
  }
});

beneficiarySchema.index({
  needCategory: 1,
  'address.city': 1,
  verificationStatus: 1,
  status: 1,
});

beneficiarySchema.index({ phone: 1, needCategory: 1 });
beneficiarySchema.index({ 'address.city': 1, 'address.fullAddress': 1 });
beneficiarySchema.index({ 'fraud.riskScore': -1 });
beneficiarySchema.index({ 'fraud.requiresManualReview': 1 });
beneficiarySchema.index({ createdAt: -1 });

module.exports = mongoose.model('Beneficiary', beneficiarySchema);
