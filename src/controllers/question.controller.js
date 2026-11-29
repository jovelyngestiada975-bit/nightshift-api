'use strict';

const { matchedData } = require('express-validator');
const questionService = require('../services/question.service');

function choiceToJson(choice) {
  return {
    id: choice.choice_id,
    position: choice.position,
    body: choice.body,
    is_correct: choice.is_correct,
  };
}

function toJson(question) {
  return {
    id: question.question_id,
    shift_id: question.shift_id,
    position: question.position,
    prompt: question.prompt,
    time_limit_sec: question.time_limit_sec,
    base_points: question.base_points,
    created_at: question.created_at,
    choices: Array.isArray(question.choices) ? question.choices.map(choiceToJson) : [],
  };
}

async function list(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const questions = await questionService.list(id, req.user);
  res.status(200).json(questions.map(toJson));
}

async function create(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const question = await questionService.create(id, data, req.user);
  res.status(201).json(toJson(question));
}

async function update(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  const question = await questionService.update(id, questionId, changes, req.user);
  res.status(200).json(toJson(question));
}

async function remove(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  await questionService.remove(id, questionId, req.user);
  res.status(204).end();
}

module.exports = { toJson, list, create, update, remove };