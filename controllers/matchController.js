const Donation = require('../models/Donation');
const Need = require('../models/Need');
const Match = require('../models/Match');
const Tracking = require('../models/Tracking');
const Notification = require('../models/Notification');
const sendEmail = require('../utils/sendEmail');
const { findBestMatches } = require('../utils/matchingEngine');
const { asyncHandler } = require('../middleware/errorMiddleware');

/**
 * @route   POST /api/matches/run/:donationId
 * @desc    Run the matching engine for a specific donation against all open needs.
 *          Creates 'Suggested' Match records ranked by score; does NOT auto-commit.
 *          NGOs then Accept/Reject the suggestion (keeps a human in the loop).
 * @access  Private (Admin, or automatically triggered after donation verification)
 */
const runMatchingForDonation = asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.donationId);

  if (!donation) {
    return res.status(404).json({
      success: false,
      message: 'Donation not found',
    });
  }

  if (!donation.isAvailableForMatching) {
    return res.status(400).json({
      success: false,
      message: 'Donation is no longer available for matching',
    });
  }

  const candidateNeeds = await Need.find({
    category: donation.category,
    status: { $in: ['Open', 'Partially Fulfilled'] },
  });

  const ranked = findBestMatches(donation, candidateNeeds);

  if (ranked.length === 0) {
    await Notification.create({
      user: donation.donor,
      type: 'MatchFound',
      title: 'No suitable match found yet',
      message: `No suitable NGO need match was found yet for your donation "${donation.title}". SDMS will keep it available for future matching.`,
      relatedDonation: donation._id,
    });

    return res.status(200).json({
      success: true,
      message: 'No suitable matches found at this time',
      matches: [],
    });
  }

  const matchDocs = await Promise.all(
    ranked.slice(0, 5).map(({ need, score }) =>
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

  const topNeed = ranked[0].need;

  await Notification.create({
    user: topNeed.ngo,
    type: 'MatchFound',
    title: 'New donation match found',
    message: `A donation matching your need "${topNeed.title}" has been found with a ${ranked[0].score.totalScore}% match score.`,
    relatedDonation: donation._id,
    relatedNeed: topNeed._id,
  });

  await Notification.create({
    user: donation.donor,
    type: 'MatchFound',
    title: 'Possible NGO match found',
    message: `Your donation "${donation.title}" has ${matchDocs.length} possible match suggestion(s).`,
    relatedDonation: donation._id,
    relatedNeed: topNeed._id,
  });

  res.status(200).json({
    success: true,
    message: `${matchDocs.length} potential match(es) found`,
    matches: matchDocs,
  });
});

/**
 * @route   GET /api/matches/ngo
 * @desc    Get all match suggestions for the logged-in NGO
 * @access  Private (NGO)
 */
const getMatchesForNGO = asyncHandler(async (req, res) => {
  const matches = await Match.find({ ngo: req.user._id })
    .populate('donation')
    .populate('need')
    .populate('donor', 'name location')
    .sort({ 'scoreBreakdown.totalScore': -1 });

  res.status(200).json({
    success: true,
    count: matches.length,
    matches,
  });
});

/**
 * @route   PUT /api/matches/:id/accept
 * @desc    NGO accepts a suggested match - commits the donation to this need
 * @access  Private (NGO - target of the match)
 */
const acceptMatch = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id)
    .populate('donation')
    .populate('need');

  if (!match) {
    return res.status(404).json({
      success: false,
      message: 'Match not found',
    });
  }

  if (match.ngo.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized',
    });
  }

  if (match.status !== 'Suggested') {
    return res.status(400).json({
      success: false,
      message: `Match already ${match.status.toLowerCase()}`,
    });
  }

  match.status = 'Accepted';
  await match.save();

  const donation = match.donation;

  donation.status = 'Matched';
  donation.matchedNeed = match.need._id;
  donation.matchedNGO = req.user._id;
  donation.isAvailableForMatching = false;
  await donation.save();

  const need = match.need;

  need.quantityFulfilled.value += donation.quantity.value;

  if (need.quantityFulfilled.value >= need.quantityRequired.value) {
    need.status = 'Fulfilled';
  } else {
    need.status = 'Partially Fulfilled';
  }

  await need.save();

  await Tracking.create({
    donation: donation._id,
    trackingId: donation.trackingId,
    status: 'Matched',
    updatedBy: req.user._id,
    note: `Matched with need: ${need.title}`,
  });

  await Match.updateMany(
    {
      donation: donation._id,
      _id: { $ne: match._id },
      status: 'Suggested',
    },
    {
      status: 'Rejected',
      rejectionReason: 'Donation matched elsewhere',
    }
  );

  await Notification.create({
    user: donation.donor,
    type: 'MatchFound',
    title: 'Your donation has been matched!',
    message: `Your donation "${donation.title}" has been matched with ${req.user.name}.`,
    relatedDonation: donation._id,
    relatedNeed: need._id,
  });

  await Notification.create({
    user: req.user._id,
    type: 'MatchFound',
    title: 'Match accepted successfully',
    message: `You accepted the donation "${donation.title}" for your need "${need.title}".`,
    relatedDonation: donation._id,
    relatedNeed: need._id,
  });

  res.status(200).json({
    success: true,
    message: 'Match accepted',
    match,
    donation,
    need,
  });
});

/**
 * @route   PUT /api/matches/:id/reject
 * @desc    NGO rejects a suggested match
 * @access  Private (NGO)
 */
const rejectMatch = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  const match = await Match.findById(req.params.id)
    .populate('donation')
    .populate('need');

  if (!match) {
    return res.status(404).json({
      success: false,
      message: 'Match not found',
    });
  }

  if (match.ngo.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized',
    });
  }

  match.status = 'Rejected';
  match.rejectionReason = reason || 'Not specified';
  await match.save();

  await Notification.create({
    user: req.user._id,
    type: 'MatchFound',
    title: 'Match rejected',
    message: `You rejected the donation match for "${match.donation?.title || 'a donation'}".`,
    relatedDonation: match.donation?._id,
    relatedNeed: match.need?._id,
  });

  await Notification.create({
    user: match.donor,
    type: 'MatchFound',
    title: 'Match suggestion was rejected',
    message: `One NGO rejected the match suggestion for your donation "${match.donation?.title || 'donation'}". Your donation remains available for other suitable matches.`,
    relatedDonation: match.donation?._id,
    relatedNeed: match.need?._id,
  });

  res.status(200).json({
    success: true,
    message: 'Match rejected',
    match,
  });
});

module.exports = {
  runMatchingForDonation,
  getMatchesForNGO,
  acceptMatch,
  rejectMatch,
};