'use strict';

const sessionRepository = require('../repositories/session.repository');
const shiftRepository = require('../repositories/shift.repository');
const questionRepository = require('../repositories/question.repository');
const { notFound, forbidden, conflict } = require('../errors/app-error');
const { constraintOf } = require('../errors/db-errors');

function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function findOrFail(code) {
  const session = await sessionRepository.findByCode(code);
  if (!session) {
    throw notFound('SESSION_NOT_FOUND', `No game session has the code ${code}.`);
  }
  return session;
}

const NEXT_STATUS = {
  LOBBY: ['RUNNING', 'CLOSED'],
  RUNNING: ['CLOSED'],
  CLOSED: [],
};

async function create(shiftId, user) {
  let shift = null;
  if (shiftId) {
    shift = await shiftRepository.findById(shiftId);
    if (!shift) {
      throw notFound('SHIFT_NOT_FOUND', `No shift has the id ${shiftId}.`);
    }
  }

  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      return await sessionRepository.create({
        user_id: user.user_id,
        host_id: user.user_id,
        shift_id: shift ? shift.shift_id : null,
        join_pin: randomCode(),
        status: 'LOBBY',
        max_players: 10,
        current_position: 0,
      });
    } catch (error) {
      if (constraintOf(error) !== 'game_sessions_join_pin_key') throw error;
    }
  }
  throw new Error('Could not find a free join code after 5 attempts.');
}

async function updateSession(code, changes, user) {
  const session = await findOrFail(code);
  if (session.host_id !== user.user_id && user.role !== 'ADMIN') {
    throw forbidden('This game belongs to another host.');
  }

  const updates = {};
  const nextStatus = changes.status;

  if (nextStatus !== undefined) {
    if (!NEXT_STATUS[session.status].includes(nextStatus)) {
      throw conflict('INVALID_STATUS_CHANGE', `A ${session.status} game cannot become ${nextStatus}.`);
    }
    updates.status = nextStatus;
    if (nextStatus === 'RUNNING') {
      if (session.shift_id) {
        const count = await questionRepository.countByShift(session.shift_id);
        if (count === 0) {
          throw conflict('NO_QUESTIONS', 'Add at least one question before starting the game.');
        }
      }
      updates.started_at = new Date();
      updates.current_position = 1;
      updates.question_started_at = new Date();
    }
    if (nextStatus === 'CLOSED') {
      updates.ended_at = new Date();
    }
  }

  if (changes.current_position !== undefined) {
    const activeStatus = nextStatus || session.status;
    if (activeStatus !== 'RUNNING') {
      throw conflict('SESSION_NOT_RUNNING', 'Only a running game can advance questions.');
    }
    if (changes.current_position !== session.current_position + 1) {
      throw conflict('NOT_NEXT_QUESTION', 'You can only advance to the next question.');
    }
    const total = session.shift_id ? await questionRepository.countByShift(session.shift_id) : 0;
    if (changes.current_position > total) {
      throw conflict('NO_MORE_QUESTIONS', 'There are no more questions in this shift.');
    }
    updates.current_position = changes.current_position;
    updates.question_started_at = new Date();
  }

  return sessionRepository.update(session, updates);
}

module.exports = {
  findOrFail,
  create,
  updateSession,
};