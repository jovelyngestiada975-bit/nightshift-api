'use strict';

jest.mock('../../src/models', () => ({
  sequelize: { transaction: jest.fn((fn) => fn({})) },
}));
jest.mock('../../src/services/session.service');
jest.mock('../../src/repositories/question.repository');
jest.mock('../../src/repositories/player.repository');
jest.mock('../../src/repositories/answer.repository');

const sessionService = require('../../src/services/session.service');
const questionRepository = require('../../src/repositories/question.repository');
const playerRepository = require('../../src/repositories/player.repository');
const answerRepository = require('../../src/repositories/answer.repository');
const gameplayService = require('../../src/services/gameplay.service');

beforeEach(() => jest.clearAllMocks());

describe('gameplay.service.submitAnswer', () => {
  test('refuses unseated caller with 403 and never records an answer', async () => {
    sessionService.findOrFail.mockResolvedValue({
      session_id: 10,
      status: 'RUNNING',
      shift_id: 1,
      current_position: 1,
    });
    playerRepository.findSeat.mockResolvedValue(null);

    await expect(
      gameplayService.submitAnswer('123456', { question_id: 1, choice_id: 1 }, { user_id: 99 })
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });

    expect(answerRepository.create).not.toHaveBeenCalled();
  });

  test('refuses non-running session with 409 SESSION_NOT_RUNNING', async () => {
    sessionService.findOrFail.mockResolvedValue({ session_id: 10, status: 'LOBBY' });

    await expect(
      gameplayService.submitAnswer('123456', { question_id: 1, choice_id: 1 }, { user_id: 1 })
    ).rejects.toMatchObject({ status: 409, code: 'SESSION_NOT_RUNNING' });

    expect(answerRepository.create).not.toHaveBeenCalled();
  });

  test('refuses choice belonging to another question with 400 INVALID_CHOICE', async () => {
    sessionService.findOrFail.mockResolvedValue({
      session_id: 10,
      status: 'RUNNING',
      shift_id: 1,
      current_position: 1,
    });
    playerRepository.findSeat.mockResolvedValue({ player_id: 5 });
    questionRepository.findByShiftAndPosition.mockResolvedValue({
      question_id: 1,
      choices: [{ choice_id: 11, is_correct: true }],
    });

    await expect(
      gameplayService.submitAnswer('123456', { question_id: 1, choice_id: 999 }, { user_id: 1 })
    ).rejects.toMatchObject({ status: 400, code: 'INVALID_CHOICE' });

    expect(answerRepository.create).not.toHaveBeenCalled();
  });
});