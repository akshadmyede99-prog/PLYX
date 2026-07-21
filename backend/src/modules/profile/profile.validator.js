import Joi from 'joi';

/**
 * Validation schema for updating the User Profile
 * 
 * Ensures input sanitization and correct geographic coordinate ranges.
 */
export const updateProfileSchema = Joi.object({
  name: Joi.string()
    .min(2)
    .max(50)
    .messages({
      'string.min': 'Name must be at least 2 characters long.',
      'string.max': 'Name cannot exceed 50 characters.'
    }),
  bio: Joi.string()
    .max(500)
    .allow('', null)
    .messages({
      'string.max': 'Biography cannot exceed 500 characters.'
    }),
  avatarUrl: Joi.string()
    .uri()
    .allow('', null)
    .messages({
      'string.uri': 'Avatar URL must be a valid URI.'
    }),
  location: Joi.string()
    .max(100)
    .allow('', null)
    .messages({
      'string.max': 'Location description cannot exceed 100 characters.'
    }),
  latitude: Joi.number()
    .min(-90)
    .max(90)
    .allow(null)
    .messages({
      'number.min': 'Latitude must be between -90 and 90.',
      'number.max': 'Latitude must be between -90 and 90.'
    }),
  longitude: Joi.number()
    .min(-180)
    .max(180)
    .allow(null)
    .messages({
      'number.min': 'Longitude must be between -180 and 180.',
      'number.max': 'Longitude must be between -180 and 180.'
    })
});
