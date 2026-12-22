const Donation = require('../models/Donation');
const Tracking = require('../models/Tracking');
const Beneficiary = require('../models/Beneficiary');
const BeneficiaryAllocation = require('../models/BeneficiaryAllocation');
const Notification = require('../models/Notification');
const { rankBeneficiariesForDonation } = require('../utils/allocationEngine');
const { sendSuccess: ok, sendError: err } = require('../utils/apiResponse');
const { asyncHandler } = require('../middleware/errorMiddleware');
const logger = require('../utils/logger');

const runAllocationForDonation = asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.donationId);

  if (!donation) {
    return err(res, {
      statusCode: 404,
      message: 'Donation not found',
    });
  }

  const isOwnerNGO = donation.matchedNGO?.toString() === req.user._id.toString();

  if (!isOwnerNGO && req.user.role !== 'admin') {
    return err(res, {
      statusCode: 403,
      message: 'Not authorized to allocate this donation',
    });
  }

  const existingAllocation = await BeneficiaryAllocation.findOne({
    donation: donation._id,
    status: { $in: ['Allocated', 'DeliveryConfirmed'] },
  });

  if (existingAllocation) {
    return err(res, {
      statusCode: 400,
      message: 'This donation has already been allocated to a beneficiary',
    });
  }

  const eligibleBeneficiaries = await Beneficiary.find({
    needCategory: donation.category,
    verificationStatus: 'Verified',
    status: 'Active',
  });

  if (eligibleBeneficiaries.length === 0) {
    await Notification.create({
      user: req.user.role === 'admin' ? donation.matchedNGO : req.user._id,
      type: 'AllocationUpdate',
      title: 'No eligible beneficiary found',
      message: `No verified active beneficiary was found for donation "${donation.title}" in category "${donation.category}".`,
      relatedDonation: donation._id,
    });

    return ok(res, {
      message: 'No verified beneficiaries found for this category yet',
      data: {
        allocation: null,
      },
    });
  }

  const ranked = rankBeneficiariesForDonation(donation, eligibleBeneficiaries);
  const winner = ranked[0];

  const allocation = await BeneficiaryAllocation.create({
    donation: donation._id,
    ngo: req.user.role === 'admin' ? donation.matchedNGO : req.user._id,
    beneficiary: winner.beneficiary._id,
    scoreBreakdown: winner.score,
    consideredBeneficiaries: ranked.slice(1, 10).map((entry) => ({
      beneficiary: entry.beneficiary._id,
      totalScore: entry.score.totalScore,
    })),
    status: 'Allocated',
  });

  winner.beneficiary.previousAssistanceCount += 1;
  winner.beneficiary.lastAssistanceDate = new Date();
  winner.beneficiary.status = 'Fulfilled';

  winner.beneficiary.timeline.push({
    status: 'Allocated',
    note: `Donation "${donation.title}" allocated to this beneficiary with score ${winner.score.totalScore}/100`,
    updatedBy: req.user._id,
  });

  await winner.beneficiary.save();

  const ngoUserId = req.user.role === 'admin' ? donation.matchedNGO : req.user._id;

  await Notification.create({
    user: ngoUserId,
    type: 'AllocationUpdate',
    title: 'Beneficiary allocation completed',
    message: `Donation "${donation.title}" was allocated to beneficiary ${winner.beneficiary.name} (score: ${winner.score.totalScore}/100).`,
    relatedDonation: donation._id,
  });

  if (donation.donor) {
    await Notification.create({
      user: donation.donor,
      type: 'AllocationUpdate',
      title: 'Donation allocated to beneficiary',
      message: `Your donation "${donation.title}" has been allocated to a verified beneficiary.`,
      relatedDonation: donation._id,
    });
  }

  if (req.user.role === 'admin') {
    await Notification.create({
      user: req.user._id,
      type: 'AllocationUpdate',
      title: 'Allocation completed',
      message: `You allocated donation "${donation.title}" to beneficiary ${winner.beneficiary.name}.`,
      relatedDonation: donation._id,
    });
  }

  logger.info(
    `Allocation ${allocation._id}: donation ${donation._id} -> beneficiary ${winner.beneficiary._id} (score ${winner.score.totalScore}), ${
      ranked.length - 1
    } other candidates considered`
  );

  return ok(res, {
    statusCode: 201,
    message: 'Allocation completed',
    data: {
      allocation,
      winner: {
        beneficiaryId: winner.beneficiary.beneficiaryId,
        name: winner.beneficiary.name,
        score: winner.score.totalScore,
      },
      totalCandidatesConsidered: ranked.length,
    },
  });
});

const getMyAllocations = asyncHandler(async (req, res) => {
  const allocations = await BeneficiaryAllocation.find({ ngo: req.user._id })
    .populate('donation', 'title category trackingId status')
    .populate('beneficiary', 'beneficiaryId name needCategory urgencyLevel riskLevel')
    .sort({ createdAt: -1 });

  return ok(res, {
    message: 'Allocations fetched',
    data: allocations,
    meta: {
      count: allocations.length,
    },
  });
});

const confirmDelivery = asyncHandler(async (req, res) => {
  const allocation = await BeneficiaryAllocation.findById(req.params.id);

  if (!allocation) {
    return err(res, {
      statusCode: 404,
      message: 'Allocation not found',
    });
  }

  if (allocation.ngo.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return err(res, {
      statusCode: 403,
      message: 'Not authorized',
    });
  }

  if (allocation.status === 'DeliveryConfirmed') {
    return err(res, {
      statusCode: 400,
      message: 'Delivery is already confirmed for this allocation',
    });
  }

  allocation.status = 'DeliveryConfirmed';
  allocation.deliveryConfirmedAt = new Date();
  allocation.deliveryConfirmedBy = req.user._id;

  await allocation.save();

  const donation = await Donation.findById(allocation.donation);

  if (donation) {
    donation.status = 'Delivered';
    await donation.save();

    await Tracking.create({
      donation: donation._id,
      trackingId: donation.trackingId,
      status: 'Delivered',
      updatedBy: req.user._id,
      note: 'Donation delivered and confirmed by NGO',
    });

    await Notification.create({
      user: donation.donor,
      type: 'DeliveryUpdate',
      title: 'Donation delivered',
      message: `Your donation "${donation.title}" has been delivered successfully. Please acknowledge it from your donation tracking page.`,
      relatedDonation: donation._id,
    });

    if (donation.matchedNGO) {
      await Notification.create({
        user: donation.matchedNGO,
        type: 'DeliveryUpdate',
        title: 'Delivery confirmed',
        message: `Delivery has been confirmed for donation "${donation.title}".`,
        relatedDonation: donation._id,
      });
    }

    if (req.user.role === 'admin') {
      await Notification.create({
        user: req.user._id,
        type: 'DeliveryUpdate',
        title: 'Delivery confirmed',
        message: `You confirmed delivery for donation "${donation.title}".`,
        relatedDonation: donation._id,
      });
    }
  }

  const beneficiary = await Beneficiary.findById(allocation.beneficiary);

  if (beneficiary) {
    beneficiary.timeline.push({
      status: 'Delivery Confirmed',
      note: 'Donation successfully delivered to beneficiary',
      updatedBy: req.user._id,
    });

    await beneficiary.save();
  }

  return ok(res, {
    message: 'Delivery confirmed and donation marked as delivered',
    data: allocation,
  });
});

module.exports = {
  runAllocationForDonation,
  getMyAllocations,
  confirmDelivery,
};