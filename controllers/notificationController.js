const Notification = require('../models/Notification');
const { asyncHandler } = require('../middleware/errorMiddleware');

const emitNotificationUpdate = async (req, userId, payload = {}) => {
  const io = req.app.get('io');

  if (!io || !userId) return;

  const unreadCount = await Notification.countDocuments({
    user: userId,
    isRead: false,
  });

  io.to(userId.toString()).emit('notification:update', {
    unreadCount,
    ...payload,
  });
};

/**
 * @route   GET /api/notifications
 * @desc    Get logged-in user's notifications
 * @access  Private
 */
const getMyNotifications = asyncHandler(async (req, res) => {
  const { isRead, type, page = 1, limit = 20 } = req.query;

  const filter = {
    user: req.user._id,
  };

  if (isRead !== undefined) {
    filter.isRead = isRead === 'true';
  }

  if (type) {
    filter.type = type;
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .populate('relatedDonation', 'title trackingId status category')
      .populate('relatedNeed', 'title category priority deadline')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),

    Notification.countDocuments(filter),

    Notification.countDocuments({
      user: req.user._id,
      isRead: false,
    }),
  ]);

  res.status(200).json({
    success: true,
    count: notifications.length,
    total,
    unreadCount,
    page: Number(page),
    totalPages: Math.ceil(total / Number(limit)),
    notifications,
  });
});

/**
 * @route   GET /api/notifications/unread-count
 * @desc    Get unread notification count
 * @access  Private
 */
const getUnreadNotificationCount = asyncHandler(async (req, res) => {
  const unreadCount = await Notification.countDocuments({
    user: req.user._id,
    isRead: false,
  });

  res.status(200).json({
    success: true,
    unreadCount,
  });
});

/**
 * @route   PUT /api/notifications/:id/read
 * @desc    Mark one notification as read
 * @access  Private
 */
const markNotificationAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!notification) {
    return res.status(404).json({
      success: false,
      message: 'Notification not found',
    });
  }

  notification.isRead = true;
  await notification.save();

  await emitNotificationUpdate(req, req.user._id, {
    action: 'MARK_READ',
    notificationId: notification._id,
  });

  res.status(200).json({
    success: true,
    message: 'Notification marked as read',
    notification,
  });
});

/**
 * @route   PUT /api/notifications/read-all
 * @desc    Mark all notifications as read
 * @access  Private
 */
const markAllNotificationsAsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    {
      user: req.user._id,
      isRead: false,
    },
    {
      $set: {
        isRead: true,
      },
    }
  );

  await emitNotificationUpdate(req, req.user._id, {
    action: 'MARK_ALL_READ',
  });

  res.status(200).json({
    success: true,
    message: 'All notifications marked as read',
    updatedCount: result.modifiedCount,
  });
});

/**
 * @route   DELETE /api/notifications/:id
 * @desc    Delete one notification
 * @access  Private
 */
const deleteNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!notification) {
    return res.status(404).json({
      success: false,
      message: 'Notification not found',
    });
  }

  await emitNotificationUpdate(req, req.user._id, {
    action: 'DELETE',
    notificationId: notification._id,
  });

  res.status(200).json({
    success: true,
    message: 'Notification deleted successfully',
  });
});

module.exports = {
  getMyNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
};