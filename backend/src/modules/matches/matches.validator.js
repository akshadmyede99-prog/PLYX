import Joi from 'joi';

const SKILL_LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'PROFESSIONAL'];
const VISIBILITY_OPTIONS = ['PUBLIC', 'PRIVATE', 'INVITE_ONLY'];

/**
 * Validation schema for creating a new Match
 */
export const createMatchSchema = Joi.object({
  sportId: Joi.string()
    .uuid()
    .required()
    .messages({
      'string.uuid': 'sportId must be a valid UUID.',
      'any.required': 'sportId is a required field.'
    }),
  title: Joi.string()
    .min(3)
    .max(100)
    .required()
    .messages({
      'string.min': 'Title must be at least 3 characters long.',
      'string.max': 'Title cannot exceed 100 characters.',
      'any.required': 'Title is a required field.'
    }),
  description: Joi.string()
    .max(1000)
    .allow('', null)
    .messages({
      'string.max': 'Description cannot exceed 1000 characters.'
    }),
  location: Joi.string()
    .max(200)
    .required()
    .messages({
      'string.max': 'Location address cannot exceed 200 characters.',
      'any.required': 'Location address is a required field.'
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
    }),
  dateTime: Joi.date()
    .greater('now')
    .required()
    .messages({
      'date.greater': 'Match date and time must be in the future.',
      'any.required': 'dateTime is a required field.'
    }),
  maxPlayers: Joi.number()
    .integer()
    .min(2)
    .max(100)
    .required()
    .messages({
      'number.integer': 'maxPlayers must be an integer.',
      'number.min': 'maxPlayers must be at least 2.',
      'number.max': 'maxPlayers cannot exceed 100.',
      'any.required': 'maxPlayers is a required field.'
    }),
  requiredSkillLevel: Joi.string()
    .valid(...SKILL_LEVELS)
    .required()
    .messages({
      'any.only': 'requiredSkillLevel must be one of: BEGINNER, INTERMEDIATE, ADVANCED, PROFESSIONAL.',
      'any.required': 'requiredSkillLevel is a required field.'
    }),
  visibility: Joi.string()
    .valid(...VISIBILITY_OPTIONS)
    .default('PUBLIC')
    .messages({
      'any.only': 'Visibility must be one of: PUBLIC, PRIVATE, INVITE_ONLY.'
    })
});

/**
 * Validation schema for updating an existing Match
 */
export const updateMatchSchema = Joi.object({
  sportId: Joi.string().uuid(),
  title: Joi.string().min(3).max(100),
  description: Joi.string().max(1000).allow('', null),
  location: Joi.string().max(200),
  latitude: Joi.number().min(-90).max(90).allow(null),
  longitude: Joi.number().min(-180).max(180).allow(null),
  dateTime: Joi.date().greater('now').messages({
    'date.greater': 'Match date and time must be in the future.'
  }),
  maxPlayers: Joi.number().integer().min(2).max(100),
  requiredSkillLevel: Joi.string().valid(...SKILL_LEVELS),
  visibility: Joi.string().valid(...VISIBILITY_OPTIONS)
}).min(1); // Ensure at least one field is provided for update

/**
 * Validation schema for responding to a Join Request
 */
export const respondToJoinRequestSchema = Joi.object({
  status: Joi.string()
    .valid('ACCEPTED', 'REJECTED')
    .required()
    .messages({
      'any.only': 'Status must be either ACCEPTED or REJECTED.',
      'any.required': 'Status is a required field.'
    })
});
