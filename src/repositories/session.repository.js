'use strict';

const { GameSession } = require('../models');

function findByCode(code) {
  return GameSession.findOne({ where: { join_pin: String(code) } });
}

function findById(id) {
  return GameSession.findByPk(id);
}

async function existsForShift(shiftId) {
  const count = await GameSession.count({ where: { shift_id: shiftId } });
  return count > 0;
}

function create(data) {
  return GameSession.create(data);
}

function update(session, changes) {
  return session.update(changes);
}

module.exports = {
  findByCode,
  findById,
  existsForShift,
  create,
  update,
};