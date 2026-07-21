import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { register, login, getMe, logout } from './auth.controller.js';
import { registerSchema, loginSchema } from './auth.validator.js';
import validate from '../../middleware/validate.js';
import { protect } from '../../middleware/auth.js';

const router = Router();

// Strict Auth Limiter: Max 10 requests per 15 minutes for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    status: 'fail',
    message: 'Too many authentication attempts, please try again after 15 minutes'
  }
});

/**
 * Authentication Routes
 * Prefix: /api/auth
 */

// POST /api/auth/register
// Public endpoint to register a new user
router.post('/register', authLimiter, validate(registerSchema), register);

// POST /api/auth/login
// Public endpoint to authenticate a user and get a token
router.post('/login', authLimiter, validate(loginSchema), login);

// POST /api/auth/logout
// Clears the HttpOnly JWT session cookie
router.post('/logout', logout);

// GET /api/auth/me
// Protected endpoint that verifies JWT cookie or Bearer token and returns logged-in user profile details
router.get('/me', protect, getMe);

export default router;
