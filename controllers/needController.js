
const Need = require('../models/Need');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Match = require('../models/Match');
const Notification = require('../models/Notification');
const { findBestMatches } = require('../utils/matchingEngine');
const { asyncHandler } = require('../middleware/errorMiddleware');

/**
 * @route   POST /api/needs
 * @desc    NGO posts a new need and finds existing matching donations
 * @access  Private (Verified NGO only)
 */
const createNeed = asyncHandler(async (req, res) => {
  const {
    category,
    title,
    description,
    quantityRequired,
    priority,
    deadline,
    location,
  } = req.body;

  const need = await Need.create({
    ngo: req.user._id,
    category,
    title,
    description,
    quantityRequired,
    priority,
    deadline,
    location: location || req.user.location,
  });

  await User.findByIdAndUpdate(req.user._id, {
    $inc: { 'stats.totalNeedsPosted': 1 },
  });

  await Notification.create({
    user: req.user._id,
    type: 'NeedPosted',
    title: 'Need posted successfully',
    message: `Your need "${need.title}" has been posted successfully and is now available for matching.`,
    relatedNeed: need._id,
  });

  const adminUsers = await User.find({ role: 'admin' }).select('_id');

  if (adminUsers.length > 0) {
    await Notification.insertMany(
      adminUsers.map((admin) => ({
        user: admin._id,
        type: 'NeedPosted',
        title: 'New NGO need posted',
        message: `${req.user.name || 'An NGO'} posted a new ${need.priority} priority need: "${need.title}".`,
        relatedNeed: need._id,
      }))
    );
  }

  // Find existing available donations in the same category.
  const availableDonations = await Donation.find({
    category: need.category,
    isAvailableForMatching: true,
    status: { $in: ['Submitted', 'Verified'] },
  });

  const createdMatches = [];

  for (const donation of availableDonations) {
    // Avoid duplicate matches for the same donation and need.
    const existingMatch = await Match.findOne({
      donation: donation._id,
      need: need._id,
    });

    if (existingMatch) continue;

    // Calculate the weighted matching score.
    const rankedMatches = findBestMatches(donation, [need]);

    if (rankedMatches.length === 0) continue;

    const score = rankedMatches[0].score;

    const match = await Match.create({
      donation: donation._id,
      need: need._id,
      donor: donation.donor,
      ngo: need.ngo,
      scoreBreakdown: score,
      status: 'Suggested',
    });

    createdMatches.push(match);

    // Notify the donor.
    await Notification.create({
      user: donation.donor,
      type: 'MatchFound',
      title: 'Possible NGO match found',
      message: `Your donation "${donation.title}" has a ${score.totalScore}% match with "${need.title}".`,
      relatedDonation: donation._id,
      relatedNeed: need._id,
    });
  }

  // Notify the NGO when donation suggestions are found.
  if (createdMatches.length > 0) {
    await Notification.create({
      user: need.ngo,
      type: 'MatchFound',
      title: 'New donation matches found',
      message: `${createdMatches.length} donation match suggestion(s) found for "${need.title}".`,
      relatedDonation: createdMatches[0].donation,
      relatedNeed: need._id,
    });
  }

  res.status(201).json({
    success: true,
    message:
      createdMatches.length > 0
        ? `Need posted successfully. ${createdMatches.length} donation match suggestion(s) created.`
        : 'Need posted successfully. No suitable donations found yet.',
    need,
    matchesCreated: createdMatches.length,
  });
});

/**
 * @route   GET /api/needs/my
 * @desc    Get all needs posted by the logged-in NGO
 * @access  Private (NGO)
 */
const getMyNeeds = asyncHandler(async (req, res) => {
  const needs = await Need.find({ ngo: req.user._id }).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: needs.length,
    needs,
  });
});

/**
 * @route   GET /api/needs
 * @desc    Get all needs (search/filter) - visible to donors browsing where to help
 * @access  Private
 */
const getAllNeeds = asyncHandler(async (req, res) => {
  const { category, city, priority, status, page = 1, limit = 20 } = req.query;

  const filter = {};

  if (category) filter.category = category;
  if (city) filter['location.city'] = new RegExp(city, 'i');
  if (priority) filter.priority = priority;

  filter.status = status || { $in: ['Open', 'Partially Fulfilled'] };

  const skip = (Number(page) - 1) * Number(limit);

  const [needs, total] = await Promise.all([
    Need.find(filter)
      .populate('ngo', 'name location ngoDetails.organizationType')
      .sort({ priority: 1, deadline: 1 })
      .skip(skip)
      .limit(Number(limit)),
    Need.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    count: needs.length,
    total,
    page: Number(page),
    totalPages: Math.ceil(total / Number(limit)),
    needs,
  });
});

/**
 * @route   PUT /api/needs/:id
 * @desc    NGO updates their own need (before it's matched)
 * @access  Private (NGO - owner only)
 */
const updateNeed = asyncHandler(async (req, res) => {
  const need = await Need.findById(req.params.id);

  if (!need) {
    return res.status(404).json({
      success: false,
      message: 'Need not found',
    });
  }

  if (need.ngo.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to edit this need',
    });
  }

  const allowedFields = [
    'title',
    'description',
    'quantityRequired',
    'priority',
    'deadline',
    'status',
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      need[field] = req.body[field];
    }
  });

  await need.save();

  await Notification.create({
    user: req.user._id,
    type: 'NeedUpdated',
    title: 'Need updated',
    message: `Your need "${need.title}" has been updated successfully.`,
    relatedNeed: need._id,
  });

  res.status(200).json({
    success: true,
    message: 'Need updated',
    need,
  });
});

/**
 * @route   DELETE /api/needs/:id
 * @desc    NGO cancels their own need
 * @access  Private (NGO - owner only)
 */
const deleteNeed = asyncHandler(async (req, res) => {
  const need = await Need.findById(req.params.id);

  if (!need) {
    return res.status(404).json({
      success: false,
      message: 'Need not found',
    });
  }

  if (need.ngo.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized',
    });
  }

  need.status = 'Cancelled';
  await need.save();

  await Notification.create({
    user: req.user._id,
    type: 'NeedUpdated',
    title: 'Need cancelled',
    message: `Your need "${need.title}" has been cancelled.`,
    relatedNeed: need._id,
  });

  res.status(200).json({
    success: true,
    message: 'Need cancelled',
  });
});

module.exports = {
  createNeed,
  getMyNeeds,
  getAllNeeds,
  updateNeed,
  deleteNeed,
};
