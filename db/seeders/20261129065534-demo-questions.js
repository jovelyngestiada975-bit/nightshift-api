'use strict';

module.exports = {
  async up(queryInterface) {
    const [[existing]] = await queryInterface.sequelize.query(
      'SELECT COUNT(*)::int AS n FROM questions'
    );
    if (existing.n > 0) return;

    const [[shift]] = await queryInterface.sequelize.query(
      'SELECT shift_id FROM shifts ORDER BY shift_id ASC LIMIT 1'
    );
    if (!shift) return;

    await queryInterface.bulkInsert('questions', [
      {
        shift_id: shift.shift_id,
        position: 1,
        prompt: 'Which security camera sector covers the library main server rack?',
        time_limit_sec: 20,
        base_points: 1000,
      },
      {
        shift_id: shift.shift_id,
        position: 2,
        prompt: 'What is the safest action when Cam 04 loses signal during a power surge?',
        time_limit_sec: 20,
        base_points: 1000,
      },
    ]);

    const [qs] = await queryInterface.sequelize.query(
      'SELECT question_id, position FROM questions WHERE shift_id = :sid ORDER BY position ASC',
      { replacements: { sid: shift.shift_id } }
    );

    await queryInterface.bulkInsert('choices', [
      { question_id: qs[0].question_id, position: 1, body: 'CAM-01 Lobby', is_correct: false },
      { question_id: qs[0].question_id, position: 2, body: 'CAM-04 Server Vault', is_correct: true },
      { question_id: qs[0].question_id, position: 3, body: 'CAM-07 Archive Hall', is_correct: false },
      { question_id: qs[0].question_id, position: 4, body: 'CAM-11 Rooftop', is_correct: false },

      { question_id: qs[1].question_id, position: 1, body: 'Reboot the breaker and verify feed logs', is_correct: true },
      { question_id: qs[1].question_id, position: 2, body: 'Disable all emergency locks', is_correct: false },
      { question_id: qs[1].question_id, position: 3, body: 'Ignore the alert until dawn', is_correct: false },
      { question_id: qs[1].question_id, position: 4, body: 'Disconnect the backup generator', is_correct: false },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('choices', null, {});
    await queryInterface.bulkDelete('questions', null, {});
  },
};