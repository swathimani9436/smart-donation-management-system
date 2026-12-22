const express = require('express');
const router = express.Router();

const upload = require('../middleware/uploadMiddleware');
const { protect, authorize, requireVerifiedNGO } = require('../middleware/authMiddleware');

const {
  uploadDonationImage,
  uploadBeneficiaryDocument,
  uploadNGODocument,
  uploadBeneficiaryDocumentAndSave,
  uploadDonationImageAndSave,
} = require('../controllers/uploadController');

router.post(
  '/donation-image',
  protect,
  authorize('donor'),
  upload.single('file'),
  uploadDonationImage
);

router.post(
  '/beneficiary-document',
  protect,
  authorize('ngo'),
  requireVerifiedNGO,
  upload.single('file'),
  uploadBeneficiaryDocument
);

router.post(
  '/ngo-document',
  protect,
  authorize('ngo'),
  upload.single('file'),
  uploadNGODocument
);

router.post(
  '/beneficiary/:beneficiaryId/document',
  protect,
  authorize('ngo', 'admin'),
  upload.single('file'),
  uploadBeneficiaryDocumentAndSave
);

router.post(
  '/donation/:donationId/image',
  protect,
  authorize('donor', 'admin'),
  upload.single('file'),
  uploadDonationImageAndSave
);

module.exports = router;