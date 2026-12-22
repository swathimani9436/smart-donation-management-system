const express = require('express');
const router = express.Router();
const {
  runMatchingForDonation,
  getMatchesForNGO,
  acceptMatch,
  rejectMatch,
} = require('../controllers/matchController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.post('/run/:donationId', protect, authorize('admin', 'ngo'), runMatchingForDonation);
router.get('/ngo', protect, authorize('ngo'), getMatchesForNGO);
router.put('/:id/accept', protect, authorize('ngo'), acceptMatch);
router.put('/:id/reject', protect, authorize('ngo'), rejectMatch);

module.exports = router;
