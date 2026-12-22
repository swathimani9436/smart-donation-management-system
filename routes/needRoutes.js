const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { createNeed, getMyNeeds, getAllNeeds, updateNeed, deleteNeed } = require('../controllers/needController');
const { protect, authorize, requireVerifiedNGO } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

router.post(
  '/',
  protect,
  authorize('ngo'),
  requireVerifiedNGO,
  [
    body('category').notEmpty().withMessage('Category is required'),
    body('title').notEmpty().withMessage('Title is required'),
    body('quantityRequired.value').isNumeric().withMessage('Quantity required must be a number'),
    body('deadline').isISO8601().withMessage('Valid deadline date is required'),
  ],
  validate,
  createNeed
);

router.get('/my', protect, authorize('ngo'), getMyNeeds);
router.get('/', protect, getAllNeeds);
router.put('/:id', protect, authorize('ngo'), updateNeed);
router.delete('/:id', protect, authorize('ngo'), deleteNeed);

module.exports = router;
