const Beneficiary = require('../models/Beneficiary');
const Donation = require('../models/Donation');
const User = require('../models/User');

const uploadBufferToCloudinary = require('../utils/uploadToCloudinary');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { asyncHandler } = require('../middleware/errorMiddleware');

const getResourceType = (file) => {
  if (!file || !file.mimetype) return 'auto';
  if (file.mimetype === 'application/pdf') return 'raw';
  return 'image';
};

const uploadSingleFile = (folder) =>
  asyncHandler(async (req, res) => {
    if (!req.file) {
      return sendError(res, {
        statusCode: 400,
        message: 'No file uploaded',
      });
    }

    const result = await uploadBufferToCloudinary(
      req.file.buffer,
      folder,
      getResourceType(req.file),
      req.file.originalname
    );

    return sendSuccess(res, {
      statusCode: 201,
      message: 'File uploaded successfully',
      data: {
        url: result.secure_url,
        publicId: result.public_id,
        format: result.format,
        resourceType: result.resource_type,
        originalName: req.file.originalname,
      },
    });
  });

const uploadBeneficiaryDocumentAndSave = asyncHandler(async (req, res) => {
  const { beneficiaryId } = req.params;

  if (!req.file) {
    return sendError(res, { statusCode: 400, message: 'No file uploaded' });
  }

  const beneficiary = await Beneficiary.findById(beneficiaryId);

  if (!beneficiary) {
    return sendError(res, { statusCode: 404, message: 'Beneficiary not found' });
  }

  const isOwner =
    beneficiary.registeredByNGO.toString() === req.user._id.toString();

  if (!isOwner && req.user.role !== 'admin') {
    return sendError(res, { statusCode: 403, message: 'Not authorized' });
  }

  const result = await uploadBufferToCloudinary(
    req.file.buffer,
    'sdms/beneficiary-documents',
    getResourceType(req.file),
    req.file.originalname
  );

  beneficiary.proofDocumentUrl = result.secure_url;

  beneficiary.timeline.push({
    status: 'Document Uploaded',
    note: `Beneficiary document uploaded: ${req.file.originalname}`,
    updatedBy: req.user._id,
  });

  await beneficiary.save();

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Beneficiary document uploaded successfully',
    data: {
      beneficiary,
      file: {
        url: result.secure_url,
        publicId: result.public_id,
        format: result.format,
        resourceType: result.resource_type,
        originalName: req.file.originalname,
      },
    },
  });
});

const uploadDonationImageAndSave = asyncHandler(async (req, res) => {
  const { donationId } = req.params;

  if (!req.file) {
    return sendError(res, { statusCode: 400, message: 'No file uploaded' });
  }

  const donation = await Donation.findById(donationId);

  if (!donation) {
    return sendError(res, { statusCode: 404, message: 'Donation not found' });
  }

  const isOwner = donation.donor.toString() === req.user._id.toString();

  if (!isOwner && req.user.role !== 'admin') {
    return sendError(res, { statusCode: 403, message: 'Not authorized' });
  }

  const result = await uploadBufferToCloudinary(
    req.file.buffer,
    'sdms/donation-images',
    'image',
    req.file.originalname
  );

  donation.images.push(result.secure_url);
  await donation.save();

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Donation image uploaded successfully',
    data: {
      donation,
      file: {
        url: result.secure_url,
        publicId: result.public_id,
        format: result.format,
        resourceType: result.resource_type,
        originalName: req.file.originalname,
      },
    },
  });
});

const uploadNGODocument = asyncHandler(async (req, res) => {
  const { documentType = 'registrationCertificate' } = req.body;

  if (!req.file) {
    return sendError(res, { statusCode: 400, message: 'No file uploaded' });
  }

  const ngo = await User.findById(req.user._id);

  if (!ngo || ngo.role !== 'ngo') {
    return sendError(res, {
      statusCode: 404,
      message: 'NGO account not found',
    });
  }

  const allowedTypes = [
    'proofDocument',
    'registrationCertificate',
    'taxExemptionCertificate',
    'bankProof',
  ];

  if (!allowedTypes.includes(documentType)) {
    return sendError(res, {
      statusCode: 400,
      message:
        'Invalid document type. Allowed: proofDocument, registrationCertificate, taxExemptionCertificate, bankProof',
    });
  }

  const result = await uploadBufferToCloudinary(
    req.file.buffer,
    'sdms/ngo-documents',
    getResourceType(req.file),
    req.file.originalname
  );

  ngo.ngoDetails = ngo.ngoDetails || {};

  if (documentType === 'proofDocument') {
    ngo.ngoDetails.proofDocumentUrl = result.secure_url;
  }

  if (documentType === 'registrationCertificate') {
    ngo.ngoDetails.registrationCertificateUrl = result.secure_url;
  }

  if (documentType === 'taxExemptionCertificate') {
    ngo.ngoDetails.taxExemptionCertificateUrl = result.secure_url;
  }

  if (documentType === 'bankProof') {
    ngo.ngoDetails.bankProofUrl = result.secure_url;
  }

  ngo.verificationStage = 'Documents Uploaded';

  if (ngo.fraud) {
    ngo.fraud.missingDocuments = false;
    ngo.fraud.requiresManualReview = true;
    ngo.fraud.lastCheckedAt = new Date();
  }

  await ngo.save();

  return sendSuccess(res, {
    statusCode: 201,
    message: 'NGO document uploaded and saved successfully',
    data: {
      ngo,
      documentType,
      file: {
        url: result.secure_url,
        publicId: result.public_id,
        format: result.format,
        resourceType: result.resource_type,
        originalName: req.file.originalname,
      },
    },
  });
});

module.exports = {
  uploadDonationImage: uploadSingleFile('sdms/donations'),
  uploadBeneficiaryDocument: uploadSingleFile('sdms/beneficiary-documents'),
  uploadNGODocument,
  uploadBeneficiaryDocumentAndSave,
  uploadDonationImageAndSave,
};