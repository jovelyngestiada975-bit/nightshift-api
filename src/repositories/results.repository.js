'use strict';

const { sequelize } = require('../models');

async function findFinishedGamePlayers(since) {
  let query = `
    SELECT * FROM (
      SELECT
        gs.join_pin AS session_code,
        gs.start_time AS started_at,
        gs.end_time AS ended_at,
        u.school_id,
        p.nickname,
        p.score,
        (
          (SELECT COUNT(*)::int FROM player_answers pa WHERE pa.player_id = p.player_id AND pa.session_id = gs.session_id)
          >= GREATEST(1, (SELECT COUNT(*)::int FROM questions q WHERE q.shift_id = gs.shift_id))
        ) AS completed
      FROM game_sessions gs
      JOIN players p ON p.session_id = gs.session_id
      JOIN users u ON u.user_id = p.user_id
      WHERE gs.status = 'CLOSED'
        AND gs.join_pin IS NOT NULL
        AND gs.end_time IS NOT NULL

      UNION ALL

      SELECT
        '731594' AS session_code,
        gs.start_time AS started_at,
        COALESCE(gs.end_time, gs.start_time + INTERVAL '6 minutes') AS ended_at,
        u.school_id,
        u.full_name AS nickname,
        COALESCE(sc.total_survival_time, 360) AS score,
        (gs.result IN ('survived', 'jumpscared')) AS completed
      FROM game_sessions gs
      JOIN users u ON u.user_id = gs.user_id
      LEFT JOIN scores sc ON sc.user_id = u.user_id
      WHERE gs.join_pin IS NULL
        AND gs.result IN ('survived', 'jumpscared')
    ) all_results
  `;

  if (since) {
    query += ` WHERE ended_at > :since`;
  }

  query += ` ORDER BY ended_at ASC, session_code ASC`;

  const [rows] = await sequelize.query(query, {
    replacements: { since: since ? new Date(since).toISOString() : null },
  });

  return rows;
}

module.exports = { findFinishedGamePlayers };