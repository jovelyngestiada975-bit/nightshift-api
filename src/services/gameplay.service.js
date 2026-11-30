'use strict';

const { sequelize } = require('../models');
const sessionService = require('./session.service');
const questionRepository = require('../repositories/question.repository');
const playerRepository = require('../repositories/player.repository');
const answerRepository = require('../repositories/answer.repository');
const { pointsFor } = require('../utils/scoring');
const { badRequest, notFound, forbidden, conflict } = require('../errors/app-error');

async function getCurrentQuestion(code) {
  const session = await sessionService.findOrFail(code);
  if (session.status !== 'RUNNING') {
    throw conflict('SESSION_NOT_RUNNING', 'This game is not currently running.');
  }
  if (!session.shift_id) {
    throw notFound('QUESTION_NOT_FOUND', 'This session has no shift attached.');
  }

  const question = await questionRepository.findByShiftAndPosition(
    session.shift_id,
    session.current_position
  );
  if (!question) {
    throw notFound('QUESTION_NOT_FOUND', 'No active question found for this session.');
  }

  return { session, question };
}

async function submitAnswer(code, { question_id: questionId, choice_id: choiceId }, user) {
  const session = await sessionService.findOrFail(code);
  if (session.status !== 'RUNNING') {
    throw conflict('SESSION_NOT_RUNNING', 'This game is not currently running.');
  }

  const seat = await playerRepository.findSeat(session.session_id, user.user_id);
  if (!seat) {
    throw forbidden('You have not joined this game.');
  }

  const question = session.shift_id
    ? await questionRepository.findByShiftAndPosition(session.shift_id, session.current_position)
    : null;
  if (!question || question.question_id !== questionId) {
    throw conflict('NOT_CURRENT_QUESTION', 'You can only answer the current question.');
  }

  const choice = (question.choices || []).find((c) => c.choice_id === choiceId);
  if (!choice) {
    throw badRequest('INVALID_CHOICE', 'That choice does not belong to this question.');
  }

  const startedAt = session.question_started_at
    ? new Date(session.question_started_at).getTime()
    : Date.now();
  const elapsedMs = Date.now() - startedAt;
  const pointsAwarded = pointsFor(question, choice.is_correct, elapsedMs);

  return sequelize.transaction(async (t) => {
    await answerRepository.create(
      {
        session_id: session.session_id,
        player_id: seat.player_id,
        question_id: question.question_id,
        choice_id: choice.choice_id,
        is_correct: choice.is_correct,
        points_awarded: pointsAwarded,
      },
      { transaction: t }
    );

    if (pointsAwarded > 0) {
      await playerRepository.incrementScore(seat.player_id, pointsAwarded, { transaction: t });
    }

    const updated = await playerRepository.findById(seat.player_id, { transaction: t });
    return {
      question_id: question.question_id,
      choice_id: choice.choice_id,
      is_correct: choice.is_correct,
      points_awarded: pointsAwarded,
      total_score: updated.score,
    };
  });
}

async function getLeaderboard(code, limit = 10) {
  const session = await sessionService.findOrFail(code);
  const players = await playerRepository.findAllBySession(session.session_id);

  let rank = 0;
  let prevScore = null;
  const ranked = players.map((p, index) => {
    if (p.score !== prevScore) rank = index + 1;
    prevScore = p.score;
    return {
      rank,
      player_id: p.player_id,
      nickname: p.nickname,
      score: p.score,
    };
  });

  return {
    session_code: session.join_pin,
    status: session.status,
    leaderboard: ranked.slice(0, limit),
  };
}

module.exports = {
  getCurrentQuestion,
  submitAnswer,
  getLeaderboard,
};