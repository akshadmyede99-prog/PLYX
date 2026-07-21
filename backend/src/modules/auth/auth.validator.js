import Joi from 'joi';

/**
 * Validation schema for User Registration
 * 
 * Defines constraints on incoming payloads for registering a new player.
 */
export const registerSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address.',
      'any.required': 'Email is a required field.'
    }),
  password: Joi.string()
    .min(6)
    .required()
    .messages({
      'string.min': 'Password must be at least 6 characters long.',
      'any.required': 'Password is a required field.'
    }),
  name: Joi.string()
    .min(2)
    .max(50)
    .required()
    .messages({
      'string.min': 'Name must be at least 2 characters long.',
      'string.max': 'Name cannot exceed 50 characters.',
      'any.required': 'Name is a required field.'
    })
});

/**
 * Validation schema for User Login
 */
export const loginSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address.',
      'any.required': 'Email is a required field.'
    }),
  password: Joi.string()
    .required()
    .messages({
      'any.required': 'Password is a required field.'
    })
});
