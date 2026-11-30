'use strict';

const { matchedData } = require('express-validator');
const gameplayService = require('../services/gameplay.service');

async function getQuestion(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { session, question } = await gameplayService.getCurrentQuestion(code);

  res.status(200).json({
    session_code: session.join_pin,
    position: question.position,
    question_id: question.question_id,
    prompt: question.prompt,
    time_limit_sec: question.time_limit_sec,
    base_points: question.base_points,
    question_started_at: session.question_started_at,
    choices: (question.choices || []).map((c) => ({
      id: c.choice_id,
      position: c.position,
      body: c.body,
    })),
  });
}

async function submitAnswer(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const body = matchedData(req, { locations: ['body'] });
  const result = await gameplayService.submitAnswer(code, body, req.user);
  res.status(201).json(result);
}

async function leaderboard(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { limit } = matchedData(req, { locations: ['query'] });
  const result = await gameplayService.getLeaderboard(code, limit || 10);
  res.status(200).json(result);
}

module.exports = {
  getQuestion,
  submitAnswer,
  leaderboard,
};