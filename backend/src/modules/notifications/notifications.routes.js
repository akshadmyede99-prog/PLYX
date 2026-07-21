import { Router } from 'express';
import {
  getMyNotifications,
  markAsRead,
  markAllAsRead
} from './notifications.controller.js';
import { getNotificationsQuerySchema } from './notifications.validator.js';
import validate from '../../middleware/validate.js';
import { protect } from '../../middleware/auth.js';

const router = Router();

/**
 * Notifications Routes
 * Prefix: /api/notifications
 */

// GET /api/notifications
// Get authenticated user's notifications (newest first, paginated)
router.get('/', protect, validate(getNotificationsQuerySchema, 'query'), getMyNotifications);

// PATCH /api/notifications/read-all
// Mark all user notifications as read
router.patch('/read-all', protect, markAllAsRead);

// PATCH /api/notifications/:id/read
// Mark a specific notification as read
router.patch('/:id/read', protect, markAsRead);

export default router;
