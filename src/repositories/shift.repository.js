'use strict';

const { Op } = require('sequelize');
const { Shift, Question, Choice } = require('../models');
const { toOffset } = require('../utils/paginate');

function findPage({ hostId, page = 1, limit = 10, sort = 'shift_id', order = 'asc', q }) {
  const where = {};
  if (hostId) where.host_id = hostId;
  if (q) {
    where[Op.or] = [
      { title: { [Op.iLike]: `%${q}%` } },
      { difficulty: { [Op.iLike]: `%${q}%` } },
    ];
  }

  const { limit: take, offset } = toOffset({ page, limit });
  return Shift.findAndCountAll({
    where,
    order: [[sort, order.toUpperCase()]],
    limit: take,
    offset,
  });
}

function findById(id, { includeQuestions = false } = {}) {
  if (!includeQuestions) {
    return Shift.findByPk(id);
  }
  return Shift.findByPk(id, {
    include: [
      {
        model: Question,
        as: 'questions',
        include: [{ model: Choice, as: 'choices' }],
      },
    ],
    order: [
      [{ model: Question, as: 'questions' }, 'position', 'ASC'],
      [{ model: Question, as: 'questions' }, { model: Choice, as: 'choices' }, 'position', 'ASC'],
    ],
  });
}

function create(data) {
  return Shift.create(data);
}

function update(shift, changes) {
  return shift.update(changes);
}

function remove(shift) {
  return shift.destroy();
}

module.exports = {
  findPage,
  findById,
  create,
  update,
  remove,
};