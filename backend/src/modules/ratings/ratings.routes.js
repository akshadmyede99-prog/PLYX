import { Router } from 'express';
import { createRating, getUserRatings } from './ratings.controller.js';
import { createRatingSchema } from './ratings.validator.js';
import validate from '../../middleware/validate.js';
import { protect } from '../../middleware/auth.js';

const router = Router();

/**
 * Ratings Routes
 * Prefix: /api/ratings
 */

// POST /api/ratings
// Authenticated endpoint to rate a player after a completed match
router.post('/', protect, validate(createRatingSchema), createRating);

// GET /api/ratings/user/:userId
// Public endpoint to get aggregate stats and list of reviews for a user
router.get('/user/:userId', getUserRatings);

export default router;
