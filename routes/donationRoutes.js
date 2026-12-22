const express = require('express');
const router = express.Router();
const { body } = require('express-validator');

const {
  createDonation,
  getMyDonations,
  getAllDonations,
  trackDonation,
  downloadDonationReceipt,
  updateDonationStatus,
  acknowledgeDonation,
} = require('../controllers/donationController');

const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

router.post(
  '/',
  protect,
  authorize('donor'),
  [
    body('category').notEmpty().withMessage('Category is required'),
    body('title').notEmpty().withMessage('Title is required'),
    body('description').notEmpty().withMessage('Description is required'),
    body('quantity.value')
      .isNumeric()
      .withMessage('Quantity value must be a number'),
  ],
  validate,
  createDonation
);

router.get('/my', protect, authorize('donor'), getMyDonations);
router.get('/', protect, getAllDonations);
router.get('/track/:trackingId', trackDonation);

router.get(
  '/:id/receipt',
  protect,
  authorize('donor', 'ngo', 'admin'),
  downloadDonationReceipt
);

router.put('/:id/acknowledge', protect, authorize('donor'), acknowledgeDonation);
router.put('/:id/status', protect, authorize('ngo', 'admin'), updateDonationStatus);

module.exports = router;