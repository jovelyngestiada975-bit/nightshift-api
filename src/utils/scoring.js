'use strict';

function pointsFor(question, isCorrect, elapsedMs) {
  if (!isCorrect) return 0;

  const limitMs = question.time_limit_sec * 1000;
  const elapsed = Math.max(0, elapsedMs);
  if (elapsed > limitMs) return 0;

  return Math.round(question.base_points * (1 - elapsed / (2 * limitMs)));
}

module.exports = { pointsFor };