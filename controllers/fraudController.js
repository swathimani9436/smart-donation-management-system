const User = require('../models/User');
const Beneficiary = require('../models/Beneficiary');
const { asyncHandler } = require('../middleware/errorMiddleware');

const getFraudOverview = asyncHandler(async (req, res) => {
  const [
    suspiciousDonors,
    suspiciousNGOs,
    suspiciousBeneficiaries,
    blockedAccounts,
    duplicatePhoneBeneficiaries,
    duplicateAddressBeneficiaries,
    highRiskBeneficiaries,
    highRiskUsers,
    reviewBeneficiaries,
    reviewUsers,
  ] = await Promise.all([
    User.countDocuments({ role: 'donor', 'fraud.requiresManualReview': true }),
    User.countDocuments({ role: 'ngo', 'fraud.requiresManualReview': true }),
    Beneficiary.countDocuments({ 'fraud.requiresManualReview': true }),
    User.countDocuments({ 'fraud.isBlockedForFraud': true }),

    Beneficiary.countDocuments({ 'fraud.duplicatePhone': true }),
    Beneficiary.countDocuments({ 'fraud.duplicateAddress': true }),
    Beneficiary.countDocuments({ 'fraud.riskScore': { $gte: 50 } }),
    User.countDocuments({ 'fraud.riskScore': { $gte: 50 } }),

    Beneficiary.find({ 'fraud.requiresManualReview': true })
      .populate('registeredByNGO', 'name email registrationId')
      .sort({ 'fraud.riskScore': -1, createdAt: -1 })
      .limit(10),

    User.find({ 'fraud.requiresManualReview': true })
      .select('name email phone role registrationId verificationStatus fraud createdAt')
      .sort({ 'fraud.riskScore': -1, createdAt: -1 })
      .limit(10),
  ]);

  res.status(200).json({
    success: true,
    fraud: {
      summary: {
        suspiciousDonors,
        suspiciousNGOs,
        suspiciousBeneficiaries,
        blockedAccounts,
        duplicatePhoneBeneficiaries,
        duplicateAddressBeneficiaries,
        highRiskBeneficiaries,
        highRiskUsers,
      },
      queues: {
        reviewBeneficiaries,
        reviewUsers,
      },
    },
  });
});

const getFraudBeneficiaries = asyncHandler(async (req, res) => {
  const { riskLevel, manualReview, page = 1, limit = 20 } = req.query;

  const filter = {};

  if (riskLevel) filter['fraud.riskLevel'] = riskLevel;
  if (manualReview !== undefined) {
    filter['fraud.requiresManualReview'] = manualReview === 'true';
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [beneficiaries, total] = await Promise.all([
    Beneficiary.find(filter)
      .populate('registeredByNGO', 'name email registrationId')
      .sort({ 'fraud.riskScore': -1, createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Beneficiary.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    beneficiaries,
    total,
    page: Number(page),
    totalPages: Math.ceil(total / Number(limit)),
  });
});

const getFraudUsers = asyncHandler(async (req, res) => {
  const { role, riskLevel, manualReview, page = 1, limit = 20 } = req.query;

  const filter = {};

  if (role) filter.role = role;
  if (riskLevel) filter['fraud.riskLevel'] = riskLevel;
  if (manualReview !== undefined) {
    filter['fraud.requiresManualReview'] = manualReview === 'true';
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('name email phone role registrationId verificationStatus isActive fraud createdAt')
      .sort({ 'fraud.riskScore': -1, createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    users,
    total,
    page: Number(page),
    totalPages: Math.ceil(total / Number(limit)),
  });
});

const reviewBeneficiaryFraud = asyncHandler(async (req, res) => {
  const { decision, notes } = req.body;

  const beneficiary = await Beneficiary.findById(req.params.id);

  if (!beneficiary) {
    return res.status(404).json({
      success: false,
      message: 'Beneficiary not found',
    });
  }

  if (decision === 'clear') {
    beneficiary.fraud.requiresManualReview = false;
    beneficiary.fraud.reviewedBy = req.user._id;
    beneficiary.fraud.reviewedAt = new Date();

    beneficiary.timeline.push({
      status: 'Fraud Review Cleared',
      note: notes || 'Fraud flags reviewed and cleared by admin',
      updatedBy: req.user._id,
    });
  }

  if (decision === 'reject') {
    beneficiary.verificationStatus = 'Rejected';
    beneficiary.verificationStage = 'Rejected';
    beneficiary.status = 'Inactive';
    beneficiary.fraud.reviewedBy = req.user._id;
    beneficiary.fraud.reviewedAt = new Date();

    beneficiary.timeline.push({
      status: 'Rejected After Fraud Review',
      note: notes || 'Beneficiary rejected due to fraud risk',
      updatedBy: req.user._id,
    });
  }

  await beneficiary.save();

  res.status(200).json({
    success: true,
    message: 'Beneficiary fraud review updated',
    beneficiary,
  });
});

const reviewUserFraud = asyncHandler(async (req, res) => {
  const { decision, notes } = req.body;

  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
    });
  }

  if (decision === 'clear') {
    user.fraud.requiresManualReview = false;
    user.fraud.reviewedBy = req.user._id;
    user.fraud.reviewedAt = new Date();
  }

  if (decision === 'block') {
    user.isActive = false;
    user.fraud.isBlockedForFraud = true;
    user.fraud.requiresManualReview = false;
    user.fraud.reviewedBy = req.user._id;
    user.fraud.reviewedAt = new Date();
  }

  if (decision === 'unblock') {
    user.isActive = true;
    user.fraud.isBlockedForFraud = false;
    user.fraud.reviewedBy = req.user._id;
    user.fraud.reviewedAt = new Date();
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'User fraud review updated',
    user,
  });
});

module.exports = {
  getFraudOverview,
  getFraudBeneficiaries,
  getFraudUsers,
  reviewBeneficiaryFraud,
  reviewUserFraud,
};