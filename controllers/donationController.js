const Donation = require('../models/Donation');
const Tracking = require('../models/Tracking');
const User = require('../models/User');
const Need = require('../models/Need');
const Match = require('../models/Match');
const Notification = require('../models/Notification');

const generateTrackingId = require('../utils/generateTrackingId');
const generateTrackingQR = require('../utils/qrGenerator');
const generateDonationReceipt = require('../utils/generateDonationReceipt');
const { findBestMatches } = require('../utils/matchingEngine');
const { asyncHandler } = require('../middleware/errorMiddleware');

const createDonation = asyncHandler(async (req, res) => {
  const {
    category,
    title,
    description,
    quantity,
    condition,
    location,
    pickupPreference,
    expiryDate,
    images,
  } = req.body;

  const trackingId = generateTrackingId();

  const donation = await Donation.create({
    donor: req.user._id,
    category,
    title,
    description,
    quantity,
    condition,
    location: location || req.user.location,
    pickupPreference,
    expiryDate,
    images,
    trackingId,
    status: 'Submitted',
    isAvailableForMatching: true,
  });

  await Tracking.create({
    donation: donation._id,
    trackingId,
    status: 'Submitted',
    updatedBy: req.user._id,
    note: 'Donation submitted by donor',
  });

  await Notification.create({
    user: req.user._id,
    type: 'StatusUpdate',
    title: 'Donation submitted successfully',
    message: `Your donation "${donation.title}" has been submitted successfully. Tracking ID: ${donation.trackingId}.`,
    relatedDonation: donation._id,
  });

  await User.findByIdAndUpdate(req.user._id, {
    $inc: { 'stats.totalDonations': 1 },
  });

  let createdMatches = [];

  const candidateNeeds = await Need.find({
    category: donation.category,
    status: { $in: ['Open', 'Partially Fulfilled'] },
  });

  const rankedMatches = findBestMatches(donation, candidateNeeds);

  if (rankedMatches.length > 0) {
    createdMatches = await Promise.all(
      rankedMatches.slice(0, 5).map(({ need, score }) =>
        Match.create({
          donation: donation._id,
          need: need._id,
          donor: donation.donor,
          ngo: need.ngo,
          scoreBreakdown: score,
          status: 'Suggested',
        })
      )
    );

    const topNeed = rankedMatches[0].need;

    await Notification.create({
      user: topNeed.ngo,
      type: 'MatchFound',
      title: 'New donation match found',
      message: `A donation matching your need "${topNeed.title}" has been found with a ${rankedMatches[0].score.totalScore}% match score.`,
      relatedDonation: donation._id,
      relatedNeed: topNeed._id,
    });

    await Notification.create({
      user: req.user._id,
      type: 'MatchFound',
      title: 'Possible NGO match found',
      message: `Your donation "${donation.title}" has ${createdMatches.length} possible NGO match suggestion(s).`,
      relatedDonation: donation._id,
      relatedNeed: topNeed._id,
    });

    await Tracking.create({
      donation: donation._id,
      trackingId,
      status: 'Matched',
      updatedBy: req.user._id,
      note: `Matching engine found ${createdMatches.length} possible NGO match(es)`,
    });
  }

  res.status(201).json({
    success: true,
    message:
      createdMatches.length > 0
        ? `Donation submitted successfully. ${createdMatches.length} match suggestion(s) created.`
        : 'Donation submitted successfully. No suitable match found yet.',
    donation,
    matchesCreated: createdMatches.length,
  });
});

const getMyDonations = asyncHandler(async (req, res) => {
  const { status, category } = req.query;

  const filter = { donor: req.user._id };

  if (status) filter.status = status;
  if (category) filter.category = category;

  const donations = await Donation.find(filter)
    .populate(
      'matchedNGO',
      'name location.city registrationId ngoDetails.registrationNumber'
    )
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: donations.length,
    donations,
  });
});

const getAllDonations = asyncHandler(async (req, res) => {
  const { status, category, city, page = 1, limit = 20 } = req.query;

  const filter = {};

  if (status) filter.status = status;
  if (category) filter.category = category;
  if (city) filter['location.city'] = new RegExp(city, 'i');

  const skip = (Number(page) - 1) * Number(limit);

  const [donations, total] = await Promise.all([
    Donation.find(filter)
      .populate('donor', 'name email phone registrationId')
      .populate(
        'matchedNGO',
        'name email phone registrationId ngoDetails.registrationNumber'
      )
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Donation.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    count: donations.length,
    total,
    page: Number(page),
    totalPages: Math.ceil(total / Number(limit)),
    donations,
  });
});

const trackDonation = asyncHandler(async (req, res) => {
  const { trackingId } = req.params;

  const donation = await Donation.findOne({ trackingId })
    .populate('donor', 'name email phone registrationId')
    .populate(
      'matchedNGO',
      'name email phone location registrationId ngoDetails.registrationNumber'
    );

  if (!donation) {
    return res.status(404).json({
      success: false,
      message: 'Tracking ID not found',
    });
  }

  const history = await Tracking.find({ trackingId }).sort({ createdAt: 1 });

  const qrCode = await generateTrackingQR(trackingId);

  res.status(200).json({
    success: true,
    donation,
    history,
    qrCode,
  });
});

const downloadDonationReceipt = asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.id)
    .populate('donor', 'name email phone registrationId')
    .populate(
      'matchedNGO',
      'name email phone location registrationId ngoDetails.registrationNumber'
    );

  if (!donation) {
    return res.status(404).json({
      success: false,
      message: 'Donation not found',
    });
  }

  const isDonor =
    req.user.role === 'donor' &&
    donation.donor?._id?.toString() === req.user._id.toString();

  const isAssignedNGO =
    req.user.role === 'ngo' &&
    donation.matchedNGO?._id?.toString() === req.user._id.toString();

  const isAdmin = req.user.role === 'admin';

  if (!isDonor && !isAssignedNGO && !isAdmin) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to download this receipt',
    });
  }

  const history = await Tracking.find({
    trackingId: donation.trackingId,
  }).sort({ createdAt: 1 });

  const doc = generateDonationReceipt({
    donation,
    history,
  });

  const filename = `SDMS-Receipt-${donation.trackingId}.pdf`;

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  doc.pipe(res);
  doc.end();
});

const updateDonationStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;

  const donation = await Donation.findById(req.params.id);

  if (!donation) {
    return res.status(404).json({
      success: false,
      message: 'Donation not found',
    });
  }

  const isAssignedNGO =
    req.user.role === 'ngo' &&
    donation.matchedNGO?.toString() === req.user._id.toString();

  const isAdmin = req.user.role === 'admin';

  if (!isAssignedNGO && !isAdmin) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to update this donation',
    });
  }

  const validTransitions = {
    Submitted: ['Verified', 'Cancelled', 'Matched'],
    Verified: ['Matched', 'Cancelled'],
    Matched: ['Scheduled', 'Cancelled'],
    Scheduled: ['In Transit', 'Cancelled'],
    'In Transit': ['Delivered'],
    Delivered: ['Acknowledged'],
    Acknowledged: [],
    Cancelled: [],
  };

  if (!validTransitions[donation.status]?.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Cannot transition from '${donation.status}' to '${status}'`,
    });
  }

  donation.status = status;
  await donation.save();

  await Tracking.create({
    donation: donation._id,
    trackingId: donation.trackingId,
    status,
    updatedBy: req.user._id,
    note: note || `Status updated to ${status}`,
  });

  await Notification.create({
    user: donation.donor,
    type: 'StatusUpdate',
    title: 'Donation status updated',
    message: `Your donation "${donation.title}" status has been updated to "${status}".`,
    relatedDonation: donation._id,
  });

  if (donation.matchedNGO) {
    await Notification.create({
      user: donation.matchedNGO,
      type: 'StatusUpdate',
      title: 'Donation status updated',
      message: `Donation "${donation.title}" status has been updated to "${status}".`,
      relatedDonation: donation._id,
    });
  }

  if (status === 'Acknowledged') {
    await User.findByIdAndUpdate(donation.donor, {
      $inc: { 'stats.totalFulfilled': 1 },
    });
  }

  res.status(200).json({
    success: true,
    message: 'Status updated',
    donation,
  });
});

const acknowledgeDonation = asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.id);

  if (!donation) {
    return res.status(404).json({
      success: false,
      message: 'Donation not found',
    });
  }

  if (donation.donor.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to acknowledge this donation',
    });
  }

  if (donation.status !== 'Delivered') {
    return res.status(400).json({
      success: false,
      message: `Only delivered donations can be acknowledged. Current status: ${donation.status}`,
    });
  }

  donation.status = 'Acknowledged';
  await donation.save();

  await Tracking.create({
    donation: donation._id,
    trackingId: donation.trackingId,
    status: 'Acknowledged',
    updatedBy: req.user._id,
    note: 'Donor acknowledged successful delivery',
  });

  await User.findByIdAndUpdate(donation.donor, {
    $inc: { 'stats.totalFulfilled': 1 },
  });

  if (donation.matchedNGO) {
    await Notification.create({
      user: donation.matchedNGO,
      type: 'StatusUpdate',
      title: 'Donation acknowledged by donor',
      message: `The donor acknowledged successful delivery of "${donation.title}".`,
      relatedDonation: donation._id,
    });
  }

  await Notification.create({
    user: donation.donor,
    type: 'StatusUpdate',
    title: 'Donation completed',
    message: `You acknowledged successful delivery of "${donation.title}". Thank you for donating through SDMS.`,
    relatedDonation: donation._id,
  });

  res.status(200).json({
    success: true,
    message: 'Donation acknowledged successfully',
    donation,
  });
});

module.exports = {
  createDonation,
  getMyDonations,
  getAllDonations,
  trackDonation,
  downloadDonationReceipt,
  updateDonationStatus,
  acknowledgeDonation,
};