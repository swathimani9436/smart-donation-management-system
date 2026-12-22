
const User = require('../models/User');
const Notification = require('../models/Notification');
const generateToken = require('../utils/generateToken');
const sendEmail = require('../utils/sendEmail');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { detectDonorFraud, detectNGOFraud } = require('../utils/fraudDetection');

const ALLOWED_EMAIL_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'icloud.com',
  'sastra.ac.in',
  'src.sastra.edu',
];

const BLOCKED_EMAIL_DOMAINS = [
  'gamil.com',
  'gmial.com',
  'gnail.com',
  'gmail.co',
  'gmail.con',
  'yaho.com',
  'yahoo.co',
  'outlok.com',
  'hotnail.com',
  'mail.com',
];

const isStrongPassword = (password) =>
  typeof password === 'string' &&
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&.#_-]).{8,}$/.test(password);

const validateEmailDomain = (email) => {
  const domain = email.split('@')[1]?.toLowerCase();

  if (!domain) return 'Enter a valid email address';

  if (BLOCKED_EMAIL_DOMAINS.includes(domain)) {
    return 'Please use a valid Gmail, Yahoo, Outlook, iCloud, or college email address.';
  }

  if (!ALLOWED_EMAIL_DOMAINS.includes(domain)) {
    return 'Only Gmail, Yahoo, Outlook, iCloud, or college email is allowed for registration.';
  }

  return null;
};

// Generate registration ID with collision protection.
// The unique index on registrationId in User.js is also required.
const generateRegistrationId = async (role) => {
  const year = new Date().getFullYear();

  const prefixMap = {
    donor: 'DON',
    ngo: 'NGO',
    admin: 'ADM',
  };

  const prefix = prefixMap[role] || 'USR';

  const latestUser = await User.findOne({
    role,
    registrationId: {
      $regex: `^${prefix}-${year}-\\d{6}$`,
    },
  })
    .sort({ registrationId: -1 })
    .select('registrationId')
    .lean();

  const lastNumber = latestUser
    ? Number(latestUser.registrationId.split('-')[2])
    : 0;

  return `${prefix}-${year}-${String(lastNumber + 1).padStart(6, '0')}`;
};

const registerUser = asyncHandler(async (req, res) => {
  const { name, password, role, phone, location, ngoDetails } = req.body;

  const cleanedName = typeof name === 'string' ? name.trim() : '';
  const email =
    typeof req.body.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : '';

  const cleanedPhone = String(phone || '').trim();

  const city =
    typeof location?.city === 'string' ? location.city.trim() : '';

  const state =
    typeof location?.state === 'string' ? location.state.trim() : '';

  if (
    !cleanedName ||
    !email ||
    !password ||
    !role ||
    !cleanedPhone ||
    !city ||
    !state
  ) {
    return res.status(400).json({
      success: false,
      message:
        'Name, email, password, role, phone, city, and state are required',
    });
  }

  if (role === 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Admin accounts cannot self-register',
    });
  }

  if (!['donor', 'ngo'].includes(role)) {
    return res.status(400).json({
      success: false,
      message: 'Role must be either donor or ngo',
    });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Enter a valid email address',
    });
  }

  const emailDomainError = validateEmailDomain(email);

  if (emailDomainError) {
    return res.status(400).json({
      success: false,
      message: emailDomainError,
    });
  }

  if (!/^[6-9]\d{9}$/.test(cleanedPhone)) {
    return res.status(400).json({
      success: false,
      message:
        'Enter a valid 10-digit Indian phone number starting with 6, 7, 8, or 9',
    });
  }

  if (!isStrongPassword(password)) {
    return res.status(400).json({
      success: false,
      message:
        'Password must be at least 8 characters and include uppercase, lowercase, number, and special character',
    });
  }

  if (
    role === 'ngo' &&
    (!ngoDetails || typeof ngoDetails.organizationType !== 'string' ||
      !ngoDetails.organizationType.trim())
  ) {
    return res.status(400).json({
      success: false,
      message: 'Organization type is required for NGO accounts',
    });
  }

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    return res.status(400).json({
      success: false,
      message: 'Email is already registered',
    });
  }

  const duplicatePhoneCount = await User.countDocuments({
    phone: cleanedPhone,
  });

  let fraudResult = {
    riskScore: 0,
    riskLevel: 'Low',
    fraudFlags: [],
    requiresManualReview: false,
  };

  if (role === 'donor') {
    fraudResult = detectDonorFraud({
      recentDonationCount: 0,
      duplicatePhoneCount,
      cancelledDonationCount: 0,
    });
  }

  if (role === 'ngo') {
    fraudResult = detectNGOFraud({
      ngo: {
        isVerified: false,
        verificationStatus: 'pending',
        ngoDetails,
      },
      pendingDeliveryCount: 0,
      rejectedBeneficiaryCount: 0,
      unconfirmedAllocations: 0,
    });
  }

  const registrationId = await generateRegistrationId(role);

  const user = await User.create({
    registrationId,
    name: cleanedName,
    email,
    password,
    role,
    phone: cleanedPhone,
    location: {
      city,
      state,
      address: location.address,
      coordinates: location.coordinates,
    },
    ngoDetails:
      role === 'ngo'
        ? {
            ...ngoDetails,
            registrationNumber: registrationId,
          }
        : undefined,
    fraud: {
      riskScore: fraudResult.riskScore,
      riskLevel: fraudResult.riskLevel,
      fraudFlags: fraudResult.fraudFlags,
      duplicatePhone: duplicatePhoneCount > 0,
      duplicateEmail: false,
      suspiciousDonationPattern: false,
      missingDocuments: fraudResult.fraudFlags.some((flag) =>
        flag.toLowerCase().includes('missing')
      ),
      requiresManualReview: fraudResult.requiresManualReview,
      isBlockedForFraud: false,
      lastCheckedAt: new Date(),
    },
  });

  await Notification.create({
    user: user._id,
    type: 'Registration',
    title: 'Welcome to SDMS',
    message:
      role === 'ngo'
        ? `Your NGO account has been created and is pending admin verification. Registration ID: ${registrationId}.`
        : `Your donor account has been created successfully. Registration ID: ${registrationId}.`,
  });

  if (fraudResult.requiresManualReview) {
    const adminUsers = await User.find({ role: 'admin' }).select('_id');

    if (adminUsers.length > 0) {
      await Notification.insertMany(
        adminUsers.map((admin) => ({
          user: admin._id,
          type: 'StatusUpdate',
          title:
            role === 'ngo'
              ? 'NGO requires admin review'
              : 'Donor requires admin review',
          message: `${user.name} registered with ${fraudResult.riskLevel} risk. ${
            fraudResult.fraudFlags.length > 0
              ? `Flags: ${fraudResult.fraudFlags.join(', ')}`
              : 'Manual review required.'
          }`,
        }))
      );
    }
  }

  // Email failure must not undo successful account registration.
  try {
    await sendEmail({
      to: user.email,
      subject: 'Welcome to Smart Donation Management System',
      html: `<p>Hi ${user.name},</p>
        <p>Your ${role} account has been created successfully.</p>
        <p><strong>Registration ID:</strong> ${registrationId}</p>
        ${
          role === 'ngo'
            ? '<p>Your account is pending verification by our admin team.</p>'
            : ''
        }`,
    });
  } catch (emailError) {
    console.error('Registration email failed:', emailError.message);
  }

  const token = generateToken(user._id, user.role);

  res.status(201).json({
    success: true,
    message:
      role === 'ngo'
        ? 'Registration successful. Your NGO account is pending admin verification.'
        : 'Registration successful.',
    token,
    user,
  });
});

const loginUser = asyncHandler(async (req, res) => {
  const email =
    typeof req.body.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : '';

  const { password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Please provide email and password',
    });
  }

  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password',
    });
  }

  if (!user.isActive) {
    return res.status(403).json({
      success: false,
      message: 'Your account has been deactivated',
    });
  }

  if (user.fraud?.isBlockedForFraud) {
    return res.status(403).json({
      success: false,
      message: 'Your account has been blocked due to fraud review.',
    });
  }

  if (user.role === 'ngo' && user.verificationStatus === 'rejected') {
    return res.status(403).json({
      success: false,
      message: `Your NGO registration was rejected. Reason: ${
        user.rejectionReason || 'Not specified'
      }`,
    });
  }

  const token = generateToken(user._id, user.role);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    token,
    user,
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  res.status(200).json({
    success: true,
    user,
  });
});

const updateMe = asyncHandler(async (req, res) => {
  const allowedFields = [
    'name',
    'phone',
    'location',
    'ngoDetails',
    'identityDocuments',
  ];

  const updates = {};

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  if (updates.ngoDetails) {
    delete updates.ngoDetails.registrationNumber;
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    success: true,
    user,
  });
});

module.exports = {
  registerUser,
  loginUser,
  getMe,
  updateMe,
};
