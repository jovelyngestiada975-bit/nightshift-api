'use strict';

const { body, param, query } = require('express-validator');

const codeParam = param('code')
  .matches(/^[1-9][0-9]{5}$/)
  .withMessage('the join code must be six digits');

const createRules = [
  body('shift_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('shift_id must be a positive whole number')
    .toInt(),
];

const patchRules = [
  codeParam,
  body('status')
    .optional()
    .isIn(['RUNNING', 'CLOSED'])
    .withMessage('status must be RUNNING or CLOSED'),
  body('current_position')
    .optional()
    .isInt({ min: 1 })
    .withMessage('current_position must be a positive whole number')
    .toInt(),
  body().custom((value) => {
    const sent = Object.keys(value || {});
    if (!sent.some((k) => ['status', 'current_position'].includes(k))) {
      throw new Error('send at least one of: status, current_position');
    }
    return true;
  }),
];

const joinRules = [
  codeParam,
  body('nickname')
    .exists()
    .withMessage('nickname is required')
    .bail()
    .isString()
    .withMessage('nickname must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 24 })
    .withMessage('nickname must be 2 to 24 characters long'),
];

const answerRules = [
  codeParam,
  body('question_id')
    .exists()
    .withMessage('question_id is required')
    .bail()
    .isInt({ min: 1 })
    .withMessage('question_id must be a positive whole number')
    .toInt(),
  body('choice_id')
    .exists()
    .withMessage('choice_id is required')
    .bail()
    .isInt({ min: 1 })
    .withMessage('choice_id must be a positive whole number')
    .toInt(),
];

const leaderboardRules = [
  codeParam,
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('limit must be between 1 and 50')
    .toInt(),
];

module.exports = {
  codeParam,
  createRules,
  patchRules,
  joinRules,
  answerRules,
  leaderboardRules,
};