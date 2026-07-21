import prisma from '../../config/db.js';

/**
 * Get authenticated user's notifications (newest first, paginated)
 * 
 * GET /api/notifications
 */
export const getMyNotifications = async (req, res, next) => {
  try {
    const { page, limit } = req.query;

    const currentPage = parseInt(page) || 1;
    const currentLimit = Math.min(parseInt(limit) || 10, 50);
    const skipCount = (currentPage - 1) * currentLimit;

    // Fetch notifications and count in parallel
    const [totalNotifications, unreadCount, notifications] = await Promise.all([
      prisma.notification.count({
        where: { userId: req.user.id }
      }),
      prisma.notification.count({
        where: { userId: req.user.id, isRead: false }
      }),
      prisma.notification.findMany({
        where: { userId: req.user.id },
        skip: skipCount,
        take: currentLimit,
        orderBy: { createdAt: 'desc' },
        include: {
          match: {
            select: {
              id: true,
              title: true,
              dateTime: true
            }
          }
        }
      })
    ]);

    const totalPages = Math.ceil(totalNotifications / currentLimit);

    return res.status(200).json({
      status: 'success',
      data: {
        pagination: {
          totalNotifications,
          unreadCount,
          totalPages,
          currentPage,
          limit: currentLimit
        },
        notifications
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Mark a specific notification as read
 * 
 * PATCH /api/notifications/:id/read
 */
export const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Find notification first to verify ownership
    const notification = await prisma.notification.findFirst({
      where: {
        id,
        userId: req.user.id
      }
    });

    if (!notification) {
      return res.status(404).json({
        status: 'fail',
        message: 'Notification not found.'
      });
    }

    // Update isRead
    const updatedNotification = await prisma.notification.update({
      where: { id },
      data: { isRead: true }
    });

    return res.status(200).json({
      status: 'success',
      message: 'Notification marked as read.',
      data: { notification: updatedNotification }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Mark all notifications for the authenticated user as read
 * 
 * PATCH /api/notifications/read-all
 */
export const markAllAsRead = async (req, res, next) => {
  try {
    const updateResult = await prisma.notification.updateMany({
      where: {
        userId: req.user.id,
        isRead: false
      },
      data: { isRead: true }
    });

    return res.status(200).json({
      status: 'success',
      message: 'All notifications marked as read.',
      data: { count: updateResult.count }
    });

  } catch (error) {
    next(error);
  }
};
