'use strict';

jest.mock('../../src/repositories/user.repository');
jest.mock('../../src/security/password');
jest.mock('../../src/security/token');

const userRepository = require('../../src/repositories/user.repository');
const password = require('../../src/security/password');
const token = require('../../src/security/token');
const authService = require('../../src/services/auth.service');

beforeEach(() => jest.clearAllMocks());

describe('auth.service', () => {
  test('register always assigns PLAYER role and stores password hash', async () => {
    password.hash.mockResolvedValue('$2b$10$fakehashvalue');
    userRepository.create.mockResolvedValue({ user_id: 1, role: 'PLAYER' });

    await authService.register({
      school_id: '2099-8801',
      full_name: 'Unit Tester',
      email: 'unit@nightshift.test',
      password: 'Password123',
      role: 'ADMIN',
    });

    expect(password.hash).toHaveBeenCalledWith('Password123');
    expect(userRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        school_id: '2099-8801',
        role: 'PLAYER',
        password_hash: '$2b$10$fakehashvalue',
      })
    );
  });

  test('login throws the exact same 401 INVALID_CREDENTIALS for unknown ID and wrong password', async () => {
    userRepository.findForLogin.mockResolvedValueOnce(null);
    password.matches.mockResolvedValueOnce(false);

    let unknownErr;
    try {
      await authService.login({ school_id: '2099-9999', password: 'Wrong123' });
    } catch (e) {
      unknownErr = e;
    }

    userRepository.findForLogin.mockResolvedValueOnce({ user_id: 1, password_hash: '$2b$10$abc' });
    password.matches.mockResolvedValueOnce(false);

    let wrongPassErr;
    try {
      await authService.login({ school_id: '2099-0001', password: 'Wrong123' });
    } catch (e) {
      wrongPassErr = e;
    }

    expect(unknownErr.status).toBe(401);
    expect(wrongPassErr.status).toBe(401);
    expect(unknownErr.code).toBe('INVALID_CREDENTIALS');
    expect(wrongPassErr.code).toBe(unknownErr.code);
    expect(wrongPassErr.message).toBe(unknownErr.message);
    expect(token.issue).not.toHaveBeenCalled();
  });
});