'use strict';

const { PlayerAnswer } = require('../models');

function create(data, { transaction } = {}) {
  return PlayerAnswer.create(data, { transaction });
}

module.exports = { create };