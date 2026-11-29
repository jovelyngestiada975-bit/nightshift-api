'use strict';

const { body, param } = require('express-validator');

const shiftIdParam = param('id')
  .isInt({ min: 1 })
  .withMessage('id must be a positive whole number')
  .toInt();

const questionIdParam = param('questionId')
  .isInt({ min: 1 })
  .withMessage('questionId must be a positive whole number')
  .toInt();

const prompt = () =>
  body('prompt')
    .exists()
    .withMessage('prompt is required')
    .bail()
    .isString()
    .withMessage('prompt must be text')
    .bail()
    .trim()
    .isLength({ min: 3, max: 500 })
    .withMessage('prompt must be 3 to 500 characters long');

const timeLimitSec = () =>
  body('time_limit_sec')
    .optional()
    .isInt({ min: 5, max: 120 })
    .withMessage('time_limit_sec must be between 5 and 120')
    .toInt();

const basePoints = () =>
  body('base_points')
    .optional()
    .isInt({ min: 100, max: 5000 })
    .withMessage('base_points must be between 100 and 5000')
    .toInt();

const choicesRules = (required = true) => [
  (required
    ? body('choices').exists().withMessage('choices is required').bail()
    : body('choices').optional()
  )
    .isArray({ min: 2, max: 6 })
    .withMessage('choices must have 2 to 6 options')
    .bail()
    .custom((items) => {
      const correctCount = items.filter((c) => c && c.is_correct === true).length;
      if (correctCount !== 1) {
        throw new Error('choices must have exactly one correct choice');
      }
      return true;
    }),
  body('choices.*.body')
    .exists()
    .withMessage('each choice body is required')
    .bail()
    .isString()
    .withMessage('each choice body must be text')
    .bail()
    .trim()
    .isLength({ min: 1, max: 255 })
    .withMessage('each choice body must be 1 to 255 characters long'),
  body('choices.*.is_correct')
    .exists()
    .withMessage('each choice is_correct is required')
    .bail()
    .isBoolean({ strict: true })
    .withMessage('each choice is_correct must be true or false'),
];

const listRules = [shiftIdParam];
const createRules = [shiftIdParam, prompt(), timeLimitSec(), basePoints(), ...choicesRules(true)];
const updateRules = [
  shiftIdParam,
  questionIdParam,
  prompt().optional(),
  timeLimitSec(),
  basePoints(),
  ...choicesRules(false),
  body().custom((value) => {
    const sent = Object.keys(value || {});
    if (!sent.some((k) => ['prompt', 'time_limit_sec', 'base_points', 'choices'].includes(k))) {
      throw new Error('send at least one of: prompt, time_limit_sec, base_points, choices');
    }
    return true;
  }),
];
const deleteRules = [shiftIdParam, questionIdParam];

module.exports = {
  listRules,
  createRules,
  updateRules,
  deleteRules,
};