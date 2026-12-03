'use strict';

const path = require('path');
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

describe('Shifts & Question Bank API', () => {
  let hostAuth;
  let otherHostAuth;
  let playerAuth;
  let shiftId;

  beforeAll(async () => {
    hostAuth = await bearer('2099-0004');
    otherHostAuth = await bearer('2099-0005');
    playerAuth = await bearer('2099-0001');
  });

  test('POST /shifts creates a shift (201) and rejects player (403)', async () => {
    const blocked = await request(app)
      .post('/api/v1/shifts')
      .set('Authorization', playerAuth)
      .send({ title: 'Blocked Shift' });
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('FORBIDDEN');

    const created = await request(app)
      .post('/api/v1/shifts')
      .set('Authorization', hostAuth)
      .send({ title: 'Supertest Shift', difficulty: 'Hard', is_public: true });
    expect(created.status).toBe(201);
    shiftId = created.body.id;
  });

  test('GET /shifts supports paging and rejects bad sort (400)', async () => {
    const list = await request(app)
      .get('/api/v1/shifts?page=1&limit=5')
      .set('Authorization', hostAuth);
    expect(list.status).toBe(200);
    expect(Array.isArray(list.body.data)).toBe(true);
    expect(list.body.meta.page).toBe(1);

    const badSort = await request(app)
      .get('/api/v1/shifts?sort=password_hash')
      .set('Authorization', hostAuth);
    expect(badSort.status).toBe(400);
    expect(badSort.body.error.code).toBe('VALIDATION_FAILED');
  });

  test('PATCH /shifts/:id enforces owner rule (403) and returns 404 on missing id', async () => {
    const notOwner = await request(app)
      .patch(`/api/v1/shifts/${shiftId}`)
      .set('Authorization', otherHostAuth)
      .send({ title: 'Hijack' });
    expect(notOwner.status).toBe(403);
    expect(notOwner.body.error.code).toBe('FORBIDDEN');

    const missing = await request(app)
      .get('/api/v1/shifts/99999')
      .set('Authorization', hostAuth);
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('SHIFT_NOT_FOUND');
  });

  test('POST /shifts/:id/questions validates single correct choice (400) and saves in transaction (201)', async () => {
    const bad = await request(app)
      .post(`/api/v1/shifts/${shiftId}/questions`)
      .set('Authorization', hostAuth)
      .send({
        prompt: 'Two correct choices?',
        choices: [
          { body: 'A', is_correct: true },
          { body: 'B', is_correct: true },
        ],
      });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('VALIDATION_FAILED');

    const ok = await request(app)
      .post(`/api/v1/shifts/${shiftId}/questions`)
      .set('Authorization', hostAuth)
      .send({
        prompt: 'Which camera monitors the server vault?',
        choices: [
          { body: 'CAM-04', is_correct: true },
          { body: 'CAM-09', is_correct: false },
        ],
      });
    expect(ok.status).toBe(201);
    expect(ok.body.choices).toHaveLength(2);
  });

  test('PUT /shifts/:id/cover accepts PNG (200) and rejects text file (400)', async () => {
    const pngPath = path.join(__dirname, '..', '..', 'postman', 'fixtures', 'cover.png');
    const txtPath = path.join(__dirname, '..', '..', 'postman', 'fixtures', 'not-a-picture.txt');

    const ok = await request(app)
      .put(`/api/v1/shifts/${shiftId}/cover`)
      .set('Authorization', hostAuth)
      .attach('cover', pngPath);
    expect(ok.status).toBe(200);
    expect(ok.body.cover_path).toMatch(/^\/uploads\/covers\//);

    const bad = await request(app)
      .put(`/api/v1/shifts/${shiftId}/cover`)
      .set('Authorization', hostAuth)
      .attach('cover', txtPath);
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('INVALID_FILE_TYPE');
  });

  test('DELETE /shifts/:id removes shift (204)', async () => {
    const res = await request(app)
      .delete(`/api/v1/shifts/${shiftId}`)
      .set('Authorization', hostAuth);
    expect(res.status).toBe(204);
  });
});