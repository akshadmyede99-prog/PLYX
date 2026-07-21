import Joi from 'joi';

// SkillLevel enum values matching the Prisma schema
const SKILL_LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'PROFESSIONAL'];

/**
 * Validation schema for selecting/updating User Sports
 */
export const selectSportsSchema = Joi.object({
  selections: Joi.array()
    .items(
      Joi.object({
        sportId: Joi.string()
          .uuid()
          .required()
          .messages({
            'string.uuid': 'sportId must be a valid UUID.',
            'any.required': 'sportId is a required field.'
          }),
        skillLevel: Joi.string()
          .valid(...SKILL_LEVELS)
          .required()
          .messages({
            'any.only': 'skillLevel must be one of: BEGINNER, INTERMEDIATE, ADVANCED, PROFESSIONAL.',
            'any.required': 'skillLevel is a required field.'
          })
      })
    )
    .required()
    .min(1)
    .messages({
      'array.min': 'You must select at least one sport.',
      'any.required': 'Selections array is required.'
    })
});
