'use strict';

const { Question, Choice } = require('../models');

function findAllByShift(shiftId) {
  return Question.findAll({
    where: { shift_id: shiftId },
    include: [{ model: Choice, as: 'choices' }],
    order: [
      ['position', 'ASC'],
      [{ model: Choice, as: 'choices' }, 'position', 'ASC'],
    ],
  });
}

function findByIdInShift(shiftId, questionId, { transaction } = {}) {
  return Question.findOne({
    where: { shift_id: shiftId, question_id: questionId },
    include: [{ model: Choice, as: 'choices' }],
    order: [[{ model: Choice, as: 'choices' }, 'position', 'ASC']],
    transaction,
  });
}

function countByShift(shiftId) {
  return Question.count({ where: { shift_id: shiftId } });
}

function findByShiftAndPosition(shiftId, position) {
  return Question.findOne({
    where: { shift_id: shiftId, position },
    include: [{ model: Choice, as: 'choices' }],
    order: [[{ model: Choice, as: 'choices' }, 'position', 'ASC']],
  });
}

async function nextPosition(shiftId, { transaction } = {}) {
  const maxPos = await Question.max('position', {
    where: { shift_id: shiftId },
    transaction,
  });
  return (maxPos || 0) + 1;
}

function createQuestion(data, { transaction } = {}) {
  return Question.create(data, { transaction });
}

function createChoices(rows, { transaction } = {}) {
  return Choice.bulkCreate(rows, { transaction });
}

function updateQuestion(question, changes, { transaction } = {}) {
  return question.update(changes, { transaction });
}

function deleteChoicesByQuestion(questionId, { transaction } = {}) {
  return Choice.destroy({ where: { question_id: questionId }, transaction });
}

function removeQuestion(question, { transaction } = {}) {
  return question.destroy({ transaction });
}

module.exports = {
  findAllByShift,
  findByIdInShift,
  countByShift,
  findByShiftAndPosition,
  nextPosition,
  createQuestion,
  createChoices,
  updateQuestion,
  deleteChoicesByQuestion,
  removeQuestion,
};