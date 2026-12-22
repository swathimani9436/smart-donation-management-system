const express = require('express');
const router = express.Router();
const {
  getPendingNGOs,
  verifyNGO,
  getAllUsers,
  toggleUserActive,
  getAnalytics,
  exportDonationsCSV,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect, authorize('admin')); // every route below requires an authenticated admin

router.get('/ngos/pending', getPendingNGOs);
router.put('/ngos/:id/verify', verifyNGO);
router.get('/users', getAllUsers);
router.put('/users/:id/toggle-active', toggleUserActive);
router.get('/analytics', getAnalytics);
router.get('/reports/donations/csv', exportDonationsCSV);

module.exports = router;
