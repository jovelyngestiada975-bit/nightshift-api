'use strict';

const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

describe('Sessions & Gameplay API', () => {
  let hostAuth;
  let p1Auth;
  let p2Auth;
  let shiftId;
  let q1Id;
  let q1CorrectId;
  let code;

  beforeAll(async () => {
    hostAuth = await bearer('2099-0004');

    await request(app).post('/api/v1/auth/register').send({
      school_id: '2099-7101',
      full_name: 'Game Player One',
      email: 'gp1@nightshift.test',
      password: 'Password123',
    });
    await request(app).post('/api/v1/auth/register').send({
      school_id: '2099-7102',
      full_name: 'Game Player Two',
      email: 'gp2@nightshift.test',
      password: 'Password123',
    });

    const l1 = await request(app)
      .post('/api/v1/auth/login')
      .send({ school_id: '2099-7101', password: 'Password123' });
    const l2 = await request(app)
      .post('/api/v1/auth/login')
      .send({ school_id: '2099-7102', password: 'Password123' });
    p1Auth = `Bearer ${l1.body.token}`;
    p2Auth = `Bearer ${l2.body.token}`;

    const shiftRes = await request(app)
      .post('/api/v1/shifts')
      .set('Authorization', hostAuth)
      .send({ title: 'Gameplay Test Shift', is_public: true });
    shiftId = shiftRes.body.id;

    const qRes = await request(app)
      .post(`/api/v1/shifts/${shiftId}/questions`)
      .set('Authorization', hostAuth)
      .send({
        prompt: 'Which door locks automatically on power cut?',
        time_limit_sec: 20,
        base_points: 1000,
        choices: [
          { body: 'North Vault Door', is_correct: true },
          { body: 'Main Lobby Door', is_correct: false },
        ],
      });
    q1Id = qRes.body.id;
    q1CorrectId = qRes.body.choices.find((c) => c.is_correct).id;
  }, 30000);

  test('full session lifecycle: create, join, rejoin, duplicate nickname 409, play, leaderboard, close', async () => {
    const created = await request(app)
      .post('/api/v1/sessions')
      .set('Authorization', hostAuth)
      .send({ shift_id: shiftId });
    expect(created.status).toBe(201);
    code = created.body.code;

    const missing = await request(app).get('/api/v1/sessions/999999');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('SESSION_NOT_FOUND');

    const j1 = await request(app)
      .post(`/api/v1/sessions/${code}/players`)
      .set('Authorization', p1Auth)
      .send({ nickname: 'RunnerOne' });
    expect(j1.status).toBe(201);
    expect(j1.body.rejoined).toBe(false);

    const rejoin = await request(app)
      .post(`/api/v1/sessions/${code}/players`)
      .set('Authorization', p1Auth)
      .send({ nickname: 'RunnerOne' });
    expect(rejoin.status).toBe(200);
    expect(rejoin.body.rejoined).toBe(true);

    const dupNick = await request(app)
      .post(`/api/v1/sessions/${code}/players`)
      .set('Authorization', p2Auth)
      .send({ nickname: 'RunnerOne' });
    expect(dupNick.status).toBe(409);
    expect(dupNick.body.error.code).toBe('NICKNAME_TAKEN');

    const j2 = await request(app)
      .post(`/api/v1/sessions/${code}/players`)
      .set('Authorization', p2Auth)
      .send({ nickname: 'RunnerTwo' });
    expect(j2.status).toBe(201);

    const started = await request(app)
      .patch(`/api/v1/sessions/${code}`)
      .set('Authorization', hostAuth)
      .send({ status: 'RUNNING' });
    expect(started.status).toBe(200);
    expect(started.body.current_position).toBe(1);

    const q = await request(app)
      .get(`/api/v1/sessions/${code}/question`)
      .set('Authorization', p1Auth);
    expect(q.status).toBe(200);
    q.body.choices.forEach((c) => expect(c.is_correct).toBeUndefined());

    const ans = await request(app)
      .post(`/api/v1/sessions/${code}/answers`)
      .set('Authorization', p1Auth)
      .send({ question_id: q1Id, choice_id: q1CorrectId });
    expect(ans.status).toBe(201);
    expect(ans.body.points_awarded).toBeGreaterThan(0);

    const twice = await request(app)
      .post(`/api/v1/sessions/${code}/answers`)
      .set('Authorization', p1Auth)
      .send({ question_id: q1Id, choice_id: q1CorrectId });
    expect(twice.status).toBe(409);
    expect(twice.body.error.code).toBe('ALREADY_ANSWERED');

    const skip = await request(app)
      .patch(`/api/v1/sessions/${code}`)
      .set('Authorization', hostAuth)
      .send({ current_position: 3 });
    expect(skip.status).toBe(409);
    expect(skip.body.error.code).toBe('NOT_NEXT_QUESTION');

    const noMore = await request(app)
      .patch(`/api/v1/sessions/${code}`)
      .set('Authorization', hostAuth)
      .send({ current_position: 2 });
    expect(noMore.status).toBe(409);
    expect(noMore.body.error.code).toBe('NO_MORE_QUESTIONS');

    const lb = await request(app).get(`/api/v1/sessions/${code}/leaderboard?limit=10`);
    expect(lb.status).toBe(200);
    expect(lb.body.leaderboard[0].rank).toBe(1);

    const closed = await request(app)
      .patch(`/api/v1/sessions/${code}`)
      .set('Authorization', hostAuth)
      .send({ status: 'CLOSED' });
    expect(closed.status).toBe(200);
  });
});