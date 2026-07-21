import { Router } from 'express';
import {
  getDiscoveryMatches,
  getCreatedMatches,
  getJoinedMatches,
  getPendingRequests
} from './dashboard.controller.js';
import { discoveryQuerySchema } from './dashboard.validator.js';
import validate from '../../middleware/validate.js';
import { protect } from '../../middleware/auth.js';

const router = Router();

/**
 * Dashboard & Discovery Routes
 * Prefix: /api/dashboard
 */

// GET /api/dashboard/upcoming
// Public search and discovery feed (supports search by title, filters, pagination, spots calculations)
router.get('/upcoming', validate(discoveryQuerySchema, 'query'), getDiscoveryMatches);

// GET /api/dashboard/created
// Authenticated user's created/organized matches list
router.get('/created', protect, getCreatedMatches);

// GET /api/dashboard/joined
// Authenticated user's joined matches list (where they are an accepted participant, excluding organized ones)
router.get('/joined', protect, getJoinedMatches);

// GET /api/dashboard/requests
// Organizers dashboard to view all incoming PENDING join requests across their organized matches
router.get('/requests', protect, getPendingRequests);

export default router;
