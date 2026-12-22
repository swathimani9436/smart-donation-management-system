const Beneficiary = require('../models/Beneficiary');
const BeneficiaryAllocation = require('../models/BeneficiaryAllocation');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Need = require('../models/Need');
const Notification = require('../models/Notification');
const sendEmail = require('../utils/sendEmail');
const { Parser } = require('json2csv');
const { asyncHandler } = require('../middleware/errorMiddleware');

const monthNames = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const formatBreakdown = (items, fallbackLabel = 'Unknown') =>
  items.map((item) => ({
    label: item._id || fallbackLabel,
    value: item.count,
  }));

const getPendingNGOs = asyncHandler(async (req, res) => {
  const ngos = await User.find({
    role: 'ngo',
    verificationStatus: 'pending',
  }).sort({ createdAt: 1 });

  res.status(200).json({
    success: true,
    count: ngos.length,
    ngos,
  });
});

const verifyNGO = asyncHandler(async (req, res) => {
  const { decision, reason } = req.body;

  if (!['approved', 'rejected'].includes(decision)) {
    return res.status(400).json({
      success: false,
      message: "Decision must be 'approved' or 'rejected'",
    });
  }

  const ngo = await User.findById(req.params.id);

  if (!ngo || ngo.role !== 'ngo') {
    return res.status(404).json({
      success: false,
      message: 'NGO not found',
    });
  }

  if (decision === 'approved') {
    const hasProof =
      ngo.ngoDetails?.proofDocumentUrl ||
      ngo.ngoDetails?.registrationCertificateUrl;

    if (!hasProof) {
      return res.status(400).json({
        success: false,
        message:
          'NGO proof document or registration certificate is required before approval',
      });
    }

    ngo.verificationStatus = 'approved';
    ngo.verificationStage = 'Approved';
    ngo.isVerified = true;
    ngo.rejectionReason = undefined;

    if (ngo.fraud) {
      ngo.fraud.requiresManualReview = false;
      ngo.fraud.reviewedBy = req.user._id;
      ngo.fraud.reviewedAt = new Date();
    }

    if (ngo.ngoDetails?.documentVerification) {
      ngo.ngoDetails.documentVerification.registrationCertificateVerified = true;
      ngo.ngoDetails.documentVerification.verifiedBy = req.user._id;
      ngo.ngoDetails.documentVerification.verifiedAt = new Date();
    }
  }

  if (decision === 'rejected') {
    ngo.verificationStatus = 'rejected';
    ngo.verificationStage = 'Rejected';
    ngo.isVerified = false;
    ngo.rejectionReason = reason || 'Not specified';

    if (ngo.fraud) {
      ngo.fraud.reviewedBy = req.user._id;
      ngo.fraud.reviewedAt = new Date();
    }
  }

  await ngo.save();

  await Notification.create({
    user: ngo._id,
    type: decision === 'approved' ? 'NGOVerified' : 'NGORejected',
    title:
      decision === 'approved'
        ? 'NGO account verified'
        : 'NGO registration rejected',
    message:
      decision === 'approved'
        ? 'Congratulations! Your NGO has been verified and can now post needs and receive matched donations.'
        : `Your NGO registration was rejected. Reason: ${
            reason || 'Not specified'
          }`,
  });

  await Notification.create({
    user: req.user._id,
    type: decision === 'approved' ? 'NGOVerified' : 'NGORejected',
    title: `NGO ${decision}`,
    message: `${ngo.name} has been ${decision}.`,
  });

  await sendEmail({
    to: ngo.email,
    subject:
      decision === 'approved'
        ? 'NGO Account Verified'
        : 'NGO Registration Update',
    html: `<p>Hi ${ngo.name},</p><p>${
      decision === 'approved'
        ? 'Your NGO has been verified. You can now post needs and receive matched donations.'
        : `Your registration was not approved. Reason: ${
            reason || 'Not specified'
          }`
    }</p>`,
  });

  res.status(200).json({
    success: true,
    message: `NGO ${decision}`,
    ngo,
  });
});

const getAllUsers = asyncHandler(async (req, res) => {
  const { role, isActive, search, page = 1, limit = 20 } = req.query;

  const filter = {};

  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive === 'true';

  if (search) {
    filter.$or = [
      { name: new RegExp(search, 'i') },
      { email: new RegExp(search, 'i') },
      { registrationId: new RegExp(search, 'i') },
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    count: users.length,
    total,
    page: Number(page),
    totalPages: Math.ceil(total / Number(limit)),
    users,
  });
});

const toggleUserActive = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
    });
  }

  user.isActive = !user.isActive;
  await user.save();

  await Notification.create({
    user: user._id,
    type: 'StatusUpdate',
    title: user.isActive ? 'Account activated' : 'Account deactivated',
    message: user.isActive
      ? 'Your SDMS account has been activated by the admin.'
      : 'Your SDMS account has been deactivated by the admin.',
  });

  await Notification.create({
    user: req.user._id,
    type: 'StatusUpdate',
    title: user.isActive ? 'User activated' : 'User deactivated',
    message: `${user.name} has been ${
      user.isActive ? 'activated' : 'deactivated'
    }.`,
  });

  res.status(200).json({
    success: true,
    message: `User ${user.isActive ? 'activated' : 'deactivated'}`,
    user,
  });
});

const getAnalytics = asyncHandler(async (req, res) => {
  const twelveMonthsAgo = new Date();
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
  twelveMonthsAgo.setDate(1);
  twelveMonthsAgo.setHours(0, 0, 0, 0);

  const [
    totalDonors,
    totalNGOs,
    verifiedNGOs,
    pendingNGOs,

    totalDonations,
    totalNeeds,
    fulfilledNeeds,

    totalBeneficiaries,
    verifiedBeneficiaries,
    pendingBeneficiaries,
    rejectedBeneficiaries,
    highRiskBeneficiaries,
    fulfilledBeneficiaries,

    totalAllocations,
    confirmedDeliveries,

    donationStatusBreakdown,
    donationCategoryBreakdown,
    donationMonthlyTrend,
    needStatusBreakdown,
    allocationStatusBreakdown,
    beneficiaryRiskBreakdown,
    topDonors,
    topNGOs,
    recentDonations,
  ] = await Promise.all([
    User.countDocuments({ role: 'donor' }),
    User.countDocuments({ role: 'ngo' }),
    User.countDocuments({ role: 'ngo', verificationStatus: 'approved' }),
    User.countDocuments({ role: 'ngo', verificationStatus: 'pending' }),

    Donation.countDocuments(),
    Need.countDocuments(),
    Need.countDocuments({ status: 'Fulfilled' }),

    Beneficiary.countDocuments(),
    Beneficiary.countDocuments({ verificationStatus: 'Verified' }),
    Beneficiary.countDocuments({ verificationStatus: 'Pending' }),
    Beneficiary.countDocuments({ verificationStatus: 'Rejected' }),
    Beneficiary.countDocuments({ riskScore: { $gte: 50 } }),
    Beneficiary.countDocuments({ status: 'Fulfilled' }),

    BeneficiaryAllocation.countDocuments(),
    BeneficiaryAllocation.countDocuments({ status: 'DeliveryConfirmed' }),

    Donation.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),

    Donation.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalQuantity: { $sum: '$quantity.value' },
        },
      },
      { $sort: { count: -1 } },
    ]),

    Donation.aggregate([
      { $match: { createdAt: { $gte: twelveMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),

    Need.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),

    BeneficiaryAllocation.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),

    Beneficiary.aggregate([
      {
        $bucket: {
          groupBy: '$riskScore',
          boundaries: [0, 25, 50, 75, 101],
          default: 'Unknown',
          output: { count: { $sum: 1 } },
        },
      },
    ]),

    User.find({ role: 'donor' })
      .select('name registrationId stats.totalDonations stats.totalFulfilled')
      .sort({ 'stats.totalDonations': -1 })
      .limit(5),

    User.find({ role: 'ngo' })
      .select(
        'name registrationId verificationStatus stats.totalNeedsPosted stats.totalFulfilled'
      )
      .sort({ 'stats.totalNeedsPosted': -1 })
      .limit(5),

    Donation.find()
      .populate('donor', 'name registrationId')
      .populate('matchedNGO', 'name registrationId')
      .sort({ createdAt: -1 })
      .limit(6),
  ]);

  const trendMap = new Map();

  donationMonthlyTrend.forEach((item) => {
    trendMap.set(`${item._id.year}-${item._id.month}`, item.count);
  });

  const monthlyDonationTrend = [];

  for (let i = 11; i >= 0; i -= 1) {
    const date = new Date();
    date.setMonth(date.getMonth() - i);

    const year = date.getFullYear();
    const month = date.getMonth() + 1;

    monthlyDonationTrend.push({
      label: `${monthNames[month - 1]} ${year}`,
      value: trendMap.get(`${year}-${month}`) || 0,
    });
  }

  const acknowledgedCount =
    donationStatusBreakdown.find((item) => item._id === 'Acknowledged')?.count ||
    0;

  const deliveredCount =
    donationStatusBreakdown.find((item) => item._id === 'Delivered')?.count ||
    0;

  const completedDonations = acknowledgedCount + deliveredCount;

  res.status(200).json({
    success: true,
    analytics: {
      users: {
        totalDonors,
        totalNGOs,
        verifiedNGOs,
        pendingNGOs,
      },

      donations: {
        totalDonations,
        completedDonations,
        completionRate: totalDonations
          ? Math.round((completedDonations / totalDonations) * 100)
          : 0,
        donationStatusBreakdown,
        donationCategoryBreakdown,
        monthlyDonationTrend,
        chartStatusBreakdown: formatBreakdown(donationStatusBreakdown),
        chartCategoryBreakdown: donationCategoryBreakdown.map((item) => ({
          label: item._id || 'Unknown',
          value: item.count,
          totalQuantity: item.totalQuantity || 0,
        })),
      },

      needs: {
        totalNeeds,
        fulfilledNeeds,
        fulfillmentRate: totalNeeds
          ? Math.round((fulfilledNeeds / totalNeeds) * 100)
          : 0,
        needStatusBreakdown,
        chartNeedStatusBreakdown: formatBreakdown(needStatusBreakdown),
      },

      beneficiaries: {
        totalBeneficiaries,
        verifiedBeneficiaries,
        pendingBeneficiaries,
        rejectedBeneficiaries,
        highRiskBeneficiaries,
        fulfilledBeneficiaries,
        beneficiaryFulfillmentRate: totalBeneficiaries
          ? Math.round((fulfilledBeneficiaries / totalBeneficiaries) * 100)
          : 0,
        beneficiaryRiskBreakdown,
        chartBeneficiaryRiskBreakdown: beneficiaryRiskBreakdown.map((item) => ({
          label:
            item._id === 0
              ? 'Low Risk'
              : item._id === 25
              ? 'Moderate Risk'
              : item._id === 50
              ? 'High Risk'
              : item._id === 75
              ? 'Critical Risk'
              : 'Unknown',
          value: item.count,
        })),
      },

      allocations: {
        totalAllocations,
        confirmedDeliveries,
        deliveryConfirmationRate: totalAllocations
          ? Math.round((confirmedDeliveries / totalAllocations) * 100)
          : 0,
        allocationStatusBreakdown,
        chartAllocationStatusBreakdown:
          formatBreakdown(allocationStatusBreakdown),
      },

      impact: {
        familiesHelped: confirmedDeliveries,
        beneficiariesHelped: fulfilledBeneficiaries,
        overallImpactScore: confirmedDeliveries * 10 + fulfilledNeeds * 5,
      },

      leaderboards: {
        topDonors,
        topNGOs,
      },

      recentActivity: {
        recentDonations,
      },
    },
  });
});

const exportDonationsCSV = asyncHandler(async (req, res) => {
  const donations = await Donation.find()
    .populate('donor', 'name email registrationId')
    .populate('matchedNGO', 'name registrationId')
    .lean();

  const flat = donations.map((d) => ({
    trackingId: d.trackingId,
    donor: d.donor?.name,
    donorRegistrationId: d.donor?.registrationId,
    donorEmail: d.donor?.email,
    category: d.category,
    title: d.title,
    quantity: `${d.quantity.value} ${d.quantity.unit}`,
    status: d.status,
    matchedNGO: d.matchedNGO?.name || 'Not matched',
    matchedNGORegistrationId: d.matchedNGO?.registrationId || 'Not matched',
    city: d.location?.city,
    createdAt: d.createdAt,
  }));

  const csv = new Parser().parse(flat);

  res.header('Content-Type', 'text/csv');
  res.attachment(`donations-report-${Date.now()}.csv`);
  res.send(csv);
});

module.exports = {
  getPendingNGOs,
  verifyNGO,
  getAllUsers,
  toggleUserActive,
  getAnalytics,
  exportDonationsCSV,
};