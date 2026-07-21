import { Router } from 'express';
import {
  createMatch,
  updateMatch,
  deleteMatch,
  getMatchById,
  getUpcomingMatches,
  joinMatch,
  leaveMatch,
  respondToJoinRequest,
  getMatchMessages,
  completeMatch
} from './matches.controller.js';
import {
  createMatchSchema,
  updateMatchSchema,
  respondToJoinRequestSchema
} from './matches.validator.js';
import validate from '../../middleware/validate.js';
import { protect } from '../../middleware/auth.js';

const router = Router();

/**
 * Match Routes
 * Prefix: /api/matches
 */

// GET /api/matches
// Public search and list upcoming matches (with filters and pagination)
router.get('/', getUpcomingMatches);

// PUT /api/matches/:id/complete - Complete a match
router.put('/:id/complete', protect, completeMatch);

// GET /api/matches/:id - Get match details
router.get('/:id', getMatchById);

// POST /api/matches
// Authenticated endpoint to create a match (automatically registers organizer as a player)
router.post('/', protect, validate(createMatchSchema), createMatch);

// PUT /api/matches/:id
// Authenticated endpoint to edit a match (restricted to organizer only)
router.put('/:id', protect, validate(updateMatchSchema), updateMatch);

// DELETE /api/matches/:id
// Authenticated endpoint to delete a match (restricted to organizer only)
router.delete('/:id', protect, deleteMatch);

// POST /api/matches/:id/join
// Request to join a match (creates a PENDING request)
router.post('/:id/join', protect, joinMatch);

// POST /api/matches/:id/leave
// Leave a match before it starts (removes the participant)
router.post('/:id/leave', protect, leaveMatch);

// PUT /api/matches/:id/requests/:userId
// Respond to a join request (accept or reject, restricted to organizer only)
router.put('/:id/requests/:userId', protect, validate(respondToJoinRequestSchema), respondToJoinRequest);

// GET /api/matches/:id/messages
// Get previous messages for a match (restricted to organizer and accepted participants)
router.get('/:id/messages', protect, getMatchMessages);

export default router;
