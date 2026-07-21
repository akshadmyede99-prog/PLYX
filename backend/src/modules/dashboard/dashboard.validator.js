import Joi from 'joi';

const SKILL_LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'PROFESSIONAL'];

/**
 * Validation schema for the discovery/upcoming search query parameters
 */
export const discoveryQuerySchema = Joi.object({
  sportId: Joi.string().uuid(),
  requiredSkillLevel: Joi.string().valid(...SKILL_LEVELS),
  location: Joi.string().max(100),
  date: Joi.date(),
  title: Joi.string().max(100),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10)
});
