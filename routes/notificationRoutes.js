const express = require('express');
const router = express.Router();

const {
  getMyNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} = require('../controllers/notificationController');

const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getMyNotifications);

router.get('/unread-count', protect, getUnreadNotificationCount);

router.put('/read-all', protect, markAllNotificationsAsRead);

router.put('/:id/read', protect, markNotificationAsRead);

router.delete('/:id', protect, deleteNotification);

module.exports = router;