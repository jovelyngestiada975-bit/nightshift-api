'use strict';

const { sequelize } = require('../models');
const questionRepository = require('../repositories/question.repository');
const shiftRepository = require('../repositories/shift.repository');
const sessionRepository = require('../repositories/session.repository');
const { notFound, forbidden, conflict } = require('../errors/app-error');

function isOwner(shift, user) {
  return shift.host_id === user.user_id || user.role === 'ADMIN';
}

async function findShiftOrFail(shiftId) {
  const shift = await shiftRepository.findById(shiftId);
  if (!shift) {
    throw notFound('SHIFT_NOT_FOUND', `No shift has the id ${shiftId}.`);
  }
  return shift;
}

async function assertEditableShift(shiftId, user) {
  const shift = await findShiftOrFail(shiftId);
  if (!isOwner(shift, user)) {
    throw forbidden('This shift belongs to another host.');
  }
  if (await sessionRepository.existsForShift(shift.shift_id)) {
    throw conflict(
      'SHIFT_IN_USE',
      'This shift has already been used in a game and cannot be edited.'
    );
  }
  return shift;
}

async function list(shiftId, user) {
  const shift = await findShiftOrFail(shiftId);
  if (!isOwner(shift, user) && !shift.is_public) {
    throw forbidden('This shift belongs to another host.');
  }
  return questionRepository.findAllByShift(shift.shift_id);
}

async function create(shiftId, data, user) {
  await assertEditableShift(shiftId, user);

  return sequelize.transaction(async (t) => {
    const position = await questionRepository.nextPosition(shiftId, { transaction: t });
    const question = await questionRepository.createQuestion(
      {
        shift_id: shiftId,
        position,
        prompt: data.prompt,
        time_limit_sec: data.time_limit_sec ?? 20,
        base_points: data.base_points ?? 1000,
      },
      { transaction: t }
    );

    const choiceRows = data.choices.map((choice, index) => ({
      question_id: question.question_id,
      position: index + 1,
      body: choice.body,
      is_correct: choice.is_correct,
    }));
    await questionRepository.createChoices(choiceRows, { transaction: t });

    return questionRepository.findByIdInShift(shiftId, question.question_id, { transaction: t });
  });
}

async function update(shiftId, questionId, changes, user) {
  await assertEditableShift(shiftId, user);

  return sequelize.transaction(async (t) => {
    const question = await questionRepository.findByIdInShift(shiftId, questionId, {
      transaction: t,
    });
    if (!question) {
      throw notFound('QUESTION_NOT_FOUND', `No question has the id ${questionId} in this shift.`);
    }

    const questionFields = {};
    if (changes.prompt !== undefined) questionFields.prompt = changes.prompt;
    if (changes.time_limit_sec !== undefined) questionFields.time_limit_sec = changes.time_limit_sec;
    if (changes.base_points !== undefined) questionFields.base_points = changes.base_points;

    if (Object.keys(questionFields).length > 0) {
      await questionRepository.updateQuestion(question, questionFields, { transaction: t });
    }

    if (changes.choices !== undefined) {
      await questionRepository.deleteChoicesByQuestion(question.question_id, { transaction: t });
      const choiceRows = changes.choices.map((choice, index) => ({
        question_id: question.question_id,
        position: index + 1,
        body: choice.body,
        is_correct: choice.is_correct,
      }));
      await questionRepository.createChoices(choiceRows, { transaction: t });
    }

    return questionRepository.findByIdInShift(shiftId, question.question_id, { transaction: t });
  });
}

async function remove(shiftId, questionId, user) {
  await assertEditableShift(shiftId, user);

  return sequelize.transaction(async (t) => {
    const question = await questionRepository.findByIdInShift(shiftId, questionId, {
      transaction: t,
    });
    if (!question) {
      throw notFound('QUESTION_NOT_FOUND', `No question has the id ${questionId} in this shift.`);
    }
    await questionRepository.removeQuestion(question, { transaction: t });
  });
}

module.exports = { list, create, update, remove };