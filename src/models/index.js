'use strict';

const { Sequelize, DataTypes } = require('sequelize');
const env = require('../config/env');
const dbConfig = require('../config/database')[env.nodeEnv];

const sequelize = dbConfig.use_env_variable
  ? new Sequelize(process.env[dbConfig.use_env_variable], dbConfig)
  : new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);

const User = require('./user')(sequelize, DataTypes);
const Shift = require('./shift')(sequelize, DataTypes);
const Question = require('./question')(sequelize, DataTypes);
const Choice = require('./choice')(sequelize, DataTypes);
const GameSession = require('./game-session')(sequelize, DataTypes);
const Player = require('./player')(sequelize, DataTypes);
const PlayerAnswer = require('./player-answer')(sequelize, DataTypes);

User.hasMany(Shift, { foreignKey: 'host_id' });
Shift.belongsTo(User, { foreignKey: 'host_id', as: 'host' });

Shift.hasMany(Question, { foreignKey: 'shift_id', as: 'questions' });
Question.belongsTo(Shift, { foreignKey: 'shift_id' });

Question.hasMany(Choice, { foreignKey: 'question_id', as: 'choices' });
Choice.belongsTo(Question, { foreignKey: 'question_id' });

GameSession.hasMany(Player, { foreignKey: 'session_id' });
Player.belongsTo(GameSession, { foreignKey: 'session_id' });

GameSession.belongsTo(User, { foreignKey: 'host_id', as: 'host' });
User.hasMany(GameSession, { foreignKey: 'host_id' });

Player.belongsTo(User, { foreignKey: 'user_id' });
User.hasMany(Player, { foreignKey: 'user_id' });

Player.hasMany(PlayerAnswer, { foreignKey: 'player_id' });
PlayerAnswer.belongsTo(Player, { foreignKey: 'player_id' });

module.exports = {
  sequelize,
  Sequelize,
  DataTypes,
  User,
  Shift,
  Question,
  Choice,
  GameSession,
  Player,
  PlayerAnswer,
};