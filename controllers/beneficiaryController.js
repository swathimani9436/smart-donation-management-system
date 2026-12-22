const Beneficiary = require('../models/Beneficiary');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { detectBeneficiaryFraud } = require('../utils/fraudDetection');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { asyncHandler } = require('../middleware/errorMiddleware');
const logger = require('../utils/logger');

const registerBeneficiary = asyncHandler(async (req, res) => {
  const {
    name,
    age,
    phone,
    address,
    familySize,
    incomeCategory,
    needCategory,
    urgencyLevel,
    proofDocumentUrl,
    documents,
    assignedVolunteer,
  } = req.body;

  const duplicatePhoneCount = await Beneficiary.countDocuments({
    phone,
    status: { $ne: 'Inactive' },
  });

  const duplicateAddressCount = address?.fullAddress
    ? await Beneficiary.countDocuments({
        'address.fullAddress': new RegExp(address.fullAddress, 'i'),
        'address.city': new RegExp(address.city || '', 'i'),
        status: { $ne: 'Inactive' },
      })
    : 0;

  const beneficiary = await Beneficiary.create({
    registeredByNGO: req.user._id,
    name,
    age,
    phone,
    address,
    familySize,
    incomeCategory,
    needCategory,
    urgencyLevel,
    proofDocumentUrl,
    documents,
    assignedVolunteer,
    verificationStage: documents ? 'Documents Uploaded' : 'Pending',
    timeline: [
      {
        status: 'Registered',
        note: 'Beneficiary registered by NGO',
        updatedBy: req.user._id,
      },
    ],
  });

  const fraudResult = detectBeneficiaryFraud({
    beneficiary,
    duplicatePhoneCount,
    duplicateAddressCount,
    previousAssistanceCount: beneficiary.previousAssistanceCount || 0,
  });

  beneficiary.fraud = {
    riskScore: fraudResult.riskScore,
    riskLevel: fraudResult.riskLevel,
    fraudFlags: fraudResult.fraudFlags,
    duplicatePhone: duplicatePhoneCount > 0,
    duplicateAddress: duplicateAddressCount >= 2,
    duplicateIdentity: false,
    requiresManualReview: fraudResult.requiresManualReview,
    reviewedBy: null,
    reviewedAt: null,
  };

  beneficiary.riskScore = fraudResult.riskScore;

  beneficiary.timeline.push({
    status: 'Fraud Risk Scored',
    note:
      fraudResult.fraudFlags.length > 0
        ? `Risk score ${fraudResult.riskScore}/100. Flags: ${fraudResult.fraudFlags.join('; ')}`
        : `Risk score ${fraudResult.riskScore}/100. No major fraud flags detected.`,
    updatedBy: req.user._id,
  });

  if (fraudResult.requiresManualReview) {
    beneficiary.timeline.push({
      status: 'Manual Review Required',
      note: 'Beneficiary requires manual verification before approval',
      updatedBy: req.user._id,
    });
  }

  await beneficiary.save();

  await Notification.create({
    user: req.user._id,
    type: 'BeneficiaryRegistered',
    title: 'Beneficiary registered',
    message: `Beneficiary "${beneficiary.name}" has been registered with risk score ${fraudResult.riskScore}/100.`,
  });

  const adminUsers = await User.find({ role: 'admin' }).select('_id');

  if (adminUsers.length > 0) {
    await Notification.insertMany(
      adminUsers.map((admin) => ({
        user: admin._id,
        type: 'BeneficiaryRegistered',
        title: fraudResult.requiresManualReview
          ? 'High-risk beneficiary requires review'
          : 'New beneficiary registered',
        message: fraudResult.requiresManualReview
          ? `${req.user.name || 'An NGO'} registered "${beneficiary.name}" with ${fraudResult.riskLevel} risk. Flags: ${fraudResult.fraudFlags.join('; ')}`
          : `${req.user.name || 'An NGO'} registered beneficiary "${beneficiary.name}".`,
      }))
    );
  }

  if (fraudResult.requiresManualReview) {
    logger.warn(
      `High risk beneficiary ${beneficiary.beneficiaryId}: ${fraudResult.fraudFlags.join('; ')}`
    );
  }

  return sendSuccess(res, {
    statusCode: 201,
    message: fraudResult.requiresManualReview
      ? 'Beneficiary registered. Manual review required.'
      : 'Beneficiary registered. Pending verification.',
    data: {
      beneficiary,
      riskFlags: fraudResult.fraudFlags,
      riskScore: fraudResult.riskScore,
      riskLevel: fraudResult.riskLevel,
    },
  });
});

const getMyBeneficiaries = asyncHandler(async (req, res) => {
  const { verificationStatus, needCategory, riskLevel, manualReview } = req.query;

  const filter = { registeredByNGO: req.user._id };

  if (verificationStatus) filter.verificationStatus = verificationStatus;
  if (needCategory) filter.needCategory = needCategory;
  if (riskLevel) filter['fraud.riskLevel'] = riskLevel;
  if (manualReview !== undefined) {
    filter['fraud.requiresManualReview'] = manualReview === 'true';
  }

  const beneficiaries = await Beneficiary.find(filter).sort({
    'fraud.riskScore': -1,
    createdAt: -1,
  });

  return sendSuccess(res, {
    message: 'Beneficiaries fetched',
    data: beneficiaries,
    meta: {
      count: beneficiaries.length,
    },
  });
});

const verifyBeneficiary = asyncHandler(async (req, res) => {
  const { decision, notes, verificationStage, documentChecks } = req.body;

  if (!['Verified', 'Rejected'].includes(decision)) {
    return sendError(res, {
      message: "Decision must be 'Verified' or 'Rejected'",
    });
  }

  const beneficiary = await Beneficiary.findById(req.params.id);

  if (!beneficiary) {
    return sendError(res, {
      statusCode: 404,
      message: 'Beneficiary not found',
    });
  }

  const isOwnerNGO =
    beneficiary.registeredByNGO.toString() === req.user._id.toString();

  const isAdmin = req.user.role === 'admin';

  if (!isOwnerNGO && !isAdmin) {
    return sendError(res, {
      statusCode: 403,
      message: 'Not authorized to verify this beneficiary',
    });
  }

  if (documentChecks) {
    if (documentChecks.identityProof !== undefined) {
      beneficiary.documents.identityProof.verified = documentChecks.identityProof;
    }

    if (documentChecks.incomeProof !== undefined) {
      beneficiary.documents.incomeProof.verified = documentChecks.incomeProof;
    }

    if (documentChecks.addressProof !== undefined) {
      beneficiary.documents.addressProof.verified = documentChecks.addressProof;
    }

    if (documentChecks.medicalProof !== undefined) {
      beneficiary.documents.medicalProof.verified = documentChecks.medicalProof;
    }
  }

  const identityVerified = beneficiary.documents?.identityProof?.verified;
  const incomeVerified = beneficiary.documents?.incomeProof?.verified;
  const addressVerified = beneficiary.documents?.addressProof?.verified;

  if (decision === 'Verified' && (!identityVerified || !incomeVerified || !addressVerified)) {
    return sendError(res, {
      statusCode: 400,
      message:
        'Identity proof, income proof, and address proof must be verified before approving beneficiary',
    });
  }

  beneficiary.verificationStatus = decision;
  beneficiary.verificationStage =
    decision === 'Verified' ? verificationStage || 'Approved' : 'Rejected';

  beneficiary.verificationNotes = notes;
  beneficiary.verifiedBy = req.user._id;
  beneficiary.verifiedAt = new Date();

  if (beneficiary.fraud) {
    beneficiary.fraud.reviewedBy = req.user._id;
    beneficiary.fraud.reviewedAt = new Date();

    if (decision === 'Verified') {
      beneficiary.fraud.requiresManualReview = false;
    }
  }

  beneficiary.timeline.push({
    status: decision === 'Verified' ? 'Verified' : 'Rejected',
    note:
      notes ||
      (decision === 'Verified'
        ? 'Beneficiary documents verified and approved'
        : 'Beneficiary rejected during verification'),
    updatedBy: req.user._id,
  });

  await beneficiary.save();

  await Notification.create({
    user: beneficiary.registeredByNGO,
    type: decision === 'Verified' ? 'BeneficiaryVerified' : 'BeneficiaryRejected',
    title:
      decision === 'Verified'
        ? 'Beneficiary verified'
        : 'Beneficiary rejected',
    message:
      decision === 'Verified'
        ? `Beneficiary "${beneficiary.name}" has been verified successfully.`
        : `Beneficiary "${beneficiary.name}" was rejected. Reason: ${
            notes || 'Not specified'
          }`,
  });

  if (req.user.role === 'admin') {
    await Notification.create({
      user: req.user._id,
      type: decision === 'Verified' ? 'BeneficiaryVerified' : 'BeneficiaryRejected',
      title:
        decision === 'Verified'
          ? 'Beneficiary verification completed'
          : 'Beneficiary rejection completed',
      message: `You marked beneficiary "${beneficiary.name}" as ${decision}.`,
    });
  }

  return sendSuccess(res, {
    message: `Beneficiary ${decision.toLowerCase()}`,
    data: beneficiary,
  });
});

const getAllBeneficiaries = asyncHandler(async (req, res) => {
  const {
    verificationStatus,
    riskMin,
    riskLevel,
    manualReview,
    city,
    page = 1,
    limit = 20,
  } = req.query;

  const filter = {};

  if (verificationStatus) filter.verificationStatus = verificationStatus;
  if (riskMin) filter['fraud.riskScore'] = { $gte: Number(riskMin) };
  if (riskLevel) filter['fraud.riskLevel'] = riskLevel;
  if (manualReview !== undefined) {
    filter['fraud.requiresManualReview'] = manualReview === 'true';
  }
  if (city) filter['address.city'] = new RegExp(city, 'i');

  const skip = (Number(page) - 1) * Number(limit);

  const [beneficiaries, total] = await Promise.all([
    Beneficiary.find(filter)
      .populate('registeredByNGO', 'name email registrationId')
      .sort({ 'fraud.riskScore': -1, createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Beneficiary.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Beneficiaries fetched',
    data: beneficiaries,
    meta: {
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
    },
  });
});

module.exports = {
  registerBeneficiary,
  getMyBeneficiaries,
  verifyBeneficiary,
  getAllBeneficiaries,
};