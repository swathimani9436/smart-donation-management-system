const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  registerBeneficiary,
  getMyBeneficiaries,
  verifyBeneficiary,
  getAllBeneficiaries,
} = require('../controllers/beneficiaryController');
const { protect, authorize, requireVerifiedNGO } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

router.post(
  '/',
  protect,
  authorize('ngo'),
  requireVerifiedNGO,
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('phone').notEmpty().withMessage('Phone is required'),
    body('address.city').notEmpty().withMessage('City is required'),
    body('address.state').notEmpty().withMessage('State is required'),
    body('incomeCategory')
      .isIn(['BPL', 'Low', 'Lower-Middle', 'Middle'])
      .withMessage('Valid income category is required'),
    body('needCategory').notEmpty().withMessage('Need category is required'),
  ],
  validate,
  registerBeneficiary
);

router.get('/my', protect, authorize('ngo'), getMyBeneficiaries);
router.put('/:id/verify', protect, authorize('ngo', 'admin'), verifyBeneficiary);
router.get('/', protect, authorize('admin'), getAllBeneficiaries);

module.exports = router;
