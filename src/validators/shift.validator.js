'use strict';

const { body, param, query } = require('express-validator');
const { pageRules, sortRules } = require('./list.validator');

const idParam = param('id')
  .isInt({ min: 1 })
  .withMessage('id must be a positive whole number')
  .toInt();

const title = () =>
  body('title')
    .exists()
    .withMessage('title is required')
    .bail()
    .isString()
    .withMessage('title must be text')
    .bail()
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('title must be 3 to 150 characters long');

const difficulty = () =>
  body('difficulty')
    .optional({ values: 'null' })
    .isString()
    .withMessage('difficulty must be text')
    .bail()
    .trim()
    .isLength({ max: 60 })
    .withMessage('difficulty must be at most 60 characters long');

const isPublic = () =>
  body('is_public')
    .optional()
    .isBoolean({ strict: true })
    .withMessage('is_public must be true or false');

const listRules = [
  ...pageRules,
  ...sortRules(['shift_id', 'title', 'difficulty', 'created_at']),
  query('q')
    .optional()
    .isString()
    .withMessage('q must be text')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('q must be at most 100 characters long'),
];

const getRules = [
  idParam,
  query('include')
    .optional()
    .equals('questions')
    .withMessage('include must be questions'),
];

const createRules = [title(), difficulty(), isPublic()];

const updateRules = [
  idParam,
  title().optional(),
  difficulty(),
  isPublic(),
  body().custom((value) => {
    const sent = Object.keys(value || {});
    if (!sent.some((key) => ['title', 'difficulty', 'is_public'].includes(key))) {
      throw new Error('send at least one of: title, difficulty, is_public');
    }
    return true;
  }),
];

module.exports = {
  idParam,
  listRules,
  getRules,
  createRules,
  updateRules,
};