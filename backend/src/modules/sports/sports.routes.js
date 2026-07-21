import { Router } from 'express';
import { getAllSports, getMySports, addSports, syncSports } from './sports.controller.js';
import { selectSportsSchema } from './sports.validator.js';
import validate from '../../middleware/validate.js';
import { protect } from '../../middleware/auth.js';

const router = Router();

/**
 * Sports Routes
 * Prefix: /api/sports
 */

// GET /api/sports
// Public endpoint to retrieve all available master sports
router.get('/', getAllSports);

// GET /api/sports/me
// Get current user's selected sports and skill levels
router.get('/me', protect, getMySports);

// POST /api/sports/me
// Add new sport selections with skill ratings (validates inputs & checks duplicate constraints)
router.post('/me', protect, validate(selectSportsSchema), addSports);

// PUT /api/sports/me
// Replace/Sync user's entire sport selection portfolio
router.put('/me', protect, validate(selectSportsSchema), syncSports);

export default router;
