'use strict';

jest.mock('../../src/models', () => ({
  sequelize: { transaction: jest.fn((fn) => fn({})) },
}));
jest.mock('../../src/repositories/question.repository');
jest.mock('../../src/repositories/shift.repository');
jest.mock('../../src/repositories/session.repository');

const shiftRepository = require('../../src/repositories/shift.repository');
const sessionRepository = require('../../src/repositories/session.repository');
const questionRepository = require('../../src/repositories/question.repository');
const questionService = require('../../src/services/question.service');

beforeEach(() => jest.clearAllMocks());

describe('question.service', () => {
  test('forbids non-owner host from adding questions', async () => {
    shiftRepository.findById.mockResolvedValue({ shift_id: 2, host_id: 5 });

    await expect(
      questionService.create(2, { prompt: 'Test?', choices: [] }, { user_id: 6, role: 'HOST' })
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });

    expect(questionRepository.createQuestion).not.toHaveBeenCalled();
  });

  test('throws 409 SHIFT_IN_USE when shift already has a game session', async () => {
    shiftRepository.findById.mockResolvedValue({ shift_id: 2, host_id: 5 });
    sessionRepository.existsForShift.mockResolvedValue(true);

    await expect(
      questionService.create(2, { prompt: 'Test?', choices: [] }, { user_id: 5, role: 'HOST' })
    ).rejects.toMatchObject({ status: 409, code: 'SHIFT_IN_USE' });

    expect(questionRepository.createQuestion).not.toHaveBeenCalled();
  });
});