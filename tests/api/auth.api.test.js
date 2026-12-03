'use strict';

const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

describe('Auth & Users API', () => {
  let newUserId;

  test('POST /auth/register creates a PLAYER regardless of body role', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      school_id: '2099-7001',
      full_name: 'Test Player',
      email: 'test7001@nightshift.test',
      password: 'Password123',
      role: 'ADMIN',
    });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('PLAYER');
    expect(res.body.user.password_hash).toBeUndefined();
    newUserId = res.body.user.user_id;
  });

  test('POST /auth/register rejects duplicate school_id with 409 SCHOOL_ID_TAKEN', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      school_id: '2099-7001',
      full_name: 'Dup User',
      email: 'dup7001@nightshift.test',
      password: 'Password123',
    });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SCHOOL_ID_TAKEN');
  });

  test('POST /auth/register rejects weak password with 400 VALIDATION_FAILED', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      school_id: '2099-7002',
      full_name: 'Weak User',
      email: 'weak7002@nightshift.test',
      password: '123',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });

  test('GET /auth/me returns 200 with valid Bearer token and 401 on invalid token', async () => {
    const token = await bearer('2099-0001');
    const ok = await request(app).get('/api/v1/auth/me').set('Authorization', token);
    expect(ok.status).toBe(200);
    expect(ok.body.user.school_id).toBe('2099-0001');

    const bad = await request(app).get('/api/v1/auth/me').set('Authorization', 'Bearer bad.token');
    expect(bad.status).toBe(401);
    expect(bad.body.error.code).toBe('INVALID_TOKEN');
  });

  test('GET /users forbids PLAYER (403) and allows ADMIN (200)', async () => {
    const playerAuth = await bearer('2099-0001');
    const adminAuth = await bearer('2099-9001');

    const forbidden = await request(app).get('/api/v1/users').set('Authorization', playerAuth);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN');

    const ok = await request(app).get('/api/v1/users').set('Authorization', adminAuth);
    expect(ok.status).toBe(200);
    expect(Array.isArray(ok.body.users)).toBe(true);
  });

  test('PATCH /users/:id/role promotes user (200) and blocks admin self-demotion (409)', async () => {
    const adminAuth = await bearer('2099-9001');

    const promoted = await request(app)
      .patch(`/api/v1/users/${newUserId}/role`)
      .set('Authorization', adminAuth)
      .send({ role: 'HOST' });
    expect(promoted.status).toBe(200);
    expect(promoted.body.user.role).toBe('HOST');

    const selfChange = await request(app)
      .patch('/api/v1/users/4/role')
      .set('Authorization', adminAuth)
      .send({ role: 'PLAYER' });
    expect(selfChange.status).toBe(409);
    expect(selfChange.body.error.code).toBe('CANNOT_CHANGE_OWN_ROLE');
  });
});