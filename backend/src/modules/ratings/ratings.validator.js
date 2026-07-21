import Joi from 'joi';

export const createRatingSchema = Joi.object({
  matchId: Joi.string().uuid().required().messages({
    'string.guid': 'Match ID must be a valid UUID.',
    'any.required': 'Match ID is required.'
  }),
  revieweeId: Joi.string().uuid().required().messages({
    'string.guid': 'Reviewee ID must be a valid UUID.',
    'any.required': 'Reviewee ID is required.'
  }),
  skillScore: Joi.number().integer().min(1).max(5).required().messages({
    'number.min': 'Skill score must be at least 1.',
    'number.max': 'Skill score cannot exceed 5.',
    'any.required': 'Skill score is required.'
  }),
  sportsmanshipScore: Joi.number().integer().min(1).max(5).required().messages({
    'number.min': 'Sportsmanship score must be at least 1.',
    'number.max': 'Sportsmanship score cannot exceed 5.',
    'any.required': 'Sportsmanship score is required.'
  }),
  comment: Joi.string().trim().max(500).allow('', null).messages({
    'string.max': 'Comment cannot exceed 500 characters.'
  })
});
