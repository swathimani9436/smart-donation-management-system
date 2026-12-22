const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { registerUser, loginUser, getMe, updateMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');

router.post(
  '/register',
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password')
  .isLength({ min: 8 })
  .withMessage('Password must be at least 8 characters'),
    body('role').isIn(['donor', 'ngo']).withMessage('Role must be donor or ngo'),
    body('phone').notEmpty().withMessage('Phone number is required'),
  ],
  validate,
  registerUser
);

router.post(
  '/login',
  [body('email').isEmail().withMessage('Valid email is required'), body('password').notEmpty()],
  validate,
  loginUser
);

router.get('/me', protect, getMe);
router.put('/me', protect, updateMe);

module.exports = router;
