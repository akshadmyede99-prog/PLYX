import { Router } from 'express';
import { getMyProfile, getPublicProfile, updateMyProfile } from './profile.controller.js';
import { updateProfileSchema } from './profile.validator.js';
import validate from '../../middleware/validate.js';
import { protect } from '../../middleware/auth.js';

const router = Router();

/**
 * Profile Routes
 * Prefix: /api/profiles
 */

// GET /api/profiles/me
// Get the currently authenticated user's private profile
router.get('/me', protect, getMyProfile);

// PUT /api/profiles/me
// Update the currently authenticated user's profile with input validation
router.put('/me', protect, validate(updateProfileSchema), updateMyProfile);

// GET /api/profiles/:userId
// Retrieve a user's public profile by user ID (accessible without authentication)
router.get('/:userId', getPublicProfile);

export default router;
