import Joi from 'joi';

/**
 * Validation schema for listing notifications query parameters
 */
export const getNotificationsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10)
});
