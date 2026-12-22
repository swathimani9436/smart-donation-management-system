const express = require('express');
const router = express.Router();

const {
  getFraudOverview,
  getFraudBeneficiaries,
  getFraudUsers,
  reviewBeneficiaryFraud,
  reviewUserFraud,
} = require('../controllers/fraudController');

const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/overview', protect, authorize('admin'), getFraudOverview);

router.get('/beneficiaries', protect, authorize('admin'), getFraudBeneficiaries);

router.get('/users', protect, authorize('admin'), getFraudUsers);

router.put(
  '/beneficiaries/:id/review',
  protect,
  authorize('admin'),
  reviewBeneficiaryFraud
);

router.put('/users/:id/review', protect, authorize('admin'), reviewUserFraud);

module.exports = router;