'use strict';

const { matchedData } = require('express-validator');
const shiftService = require('../services/shift.service');
const { envelope } = require('../utils/paginate');
const { toJson: questionToJson } = require('./question.controller');

function toJson(shift) {
  const out = {
    id: shift.shift_id,
    title: shift.title,
    difficulty: shift.difficulty,
    is_public: shift.is_public,
    cover_path: shift.cover_path || null,
    host_id: shift.host_id,
    created_at: shift.created_at,
  };
  if (Array.isArray(shift.questions)) {
    out.questions = shift.questions.map(questionToJson);
  }
  return out;
}

async function list(req, res) {
  const query = matchedData(req, { locations: ['query'] });
  const page = query.page || 1;
  const limit = query.limit || 10;
  const { rows, count } = await shiftService.list(req.user, query);
  res.status(200).json(envelope(rows.map(toJson), count, { page, limit }));
}

async function get(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const { include } = matchedData(req, { locations: ['query'] });
  const shift = await shiftService.get(id, req.user, {
    includeQuestions: include === 'questions',
  });
  res.status(200).json(toJson(shift));
}

async function create(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const shift = await shiftService.create(data, req.user);
  res.status(201).json(toJson(shift));
}

async function update(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  const shift = await shiftService.update(id, changes, req.user);
  res.status(200).json(toJson(shift));
}

async function uploadCover(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const shift = await shiftService.uploadCover(id, req.file.filename, req.user);
  res.status(200).json(toJson(shift));
}

async function remove(req, res) {
  const { id } = matchedData(req);
  await shiftService.remove(id, req.user);
  res.status(204).end();
}

module.exports = {
  list,
  get,
  create,
  update,
  uploadCover,
  remove,
};