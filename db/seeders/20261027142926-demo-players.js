'use strict';

module.exports = {
  async up(queryInterface) {
    const [[existing]] = await queryInterface.sequelize.query(
      'SELECT COUNT(*)::int AS n FROM player_answers'
    );
    if (existing.n > 0) return;

    const [[player]] = await queryInterface.sequelize.query(
      'SELECT player_id, session_id FROM players ORDER BY player_id ASC LIMIT 1'
    );
    const [[choice]] = await queryInterface.sequelize.query(
      'SELECT choice_id, question_id, is_correct FROM choices WHERE is_correct = true ORDER BY choice_id ASC LIMIT 1'
    );
    if (!player || !choice) return;

    await queryInterface.bulkInsert('player_answers', [
      {
        session_id: player.session_id,
        player_id: player.player_id,
        question_id: choice.question_id,
        choice_id: choice.choice_id,
        is_correct: choice.is_correct,
        points_awarded: 850,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('player_answers', null, {});
  },
};