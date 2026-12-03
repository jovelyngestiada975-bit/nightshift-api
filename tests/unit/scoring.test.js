'use strict';

const { pointsFor } = require('../../src/utils/scoring');

describe('pointsFor', () => {
  const question = { base_points: 1000, time_limit_sec: 20 };

  test('awards full points at 0 ms', () => {
    expect(pointsFor(question, true, 0)).toBe(1000);
  });

  test('awards 750 points half-way through a 20s question', () => {
    expect(pointsFor(question, true, 10000)).toBe(750);
  });

  test('awards half points at the exact time limit', () => {
    expect(pointsFor(question, true, 20000)).toBe(500);
  });

  test('awards 0 points when 1 ms late', () => {
    expect(pointsFor(question, true, 20001)).toBe(0);
  });

  test('awards 0 points when answer is wrong even at 0 ms', () => {
    expect(pointsFor(question, false, 0)).toBe(0);
  });
});