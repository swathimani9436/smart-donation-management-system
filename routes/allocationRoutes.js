const express = require('express');
const router = express.Router();
const {
  runAllocationForDonation,
  getMyAllocations,
  confirmDelivery,
} = require('../controllers/allocationController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.post('/run/:donationId', protect, authorize('ngo', 'admin'), runAllocationForDonation);
router.get('/ngo', protect, authorize('ngo'), getMyAllocations);
router.put('/:id/confirm-delivery', protect, authorize('ngo'), confirmDelivery);

module.exports = router;
