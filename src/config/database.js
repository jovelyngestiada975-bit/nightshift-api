// Database settings for BOTH the running API and sequelize-cli.
// Values come from .env - nothing secret is written in this file.
const env = require('./env');

const base = {
  dialect: 'postgres',
  logging: false,
  seederStorage: 'sequelize',
  pool: { max: 10, min: 0, idle: 10000 },
  ...(env.dbSsl
    ? { dialectOptions: { ssl: { require: true, rejectUnauthorized: false } } }
    : {}),
};

const settings = env.databaseUrl
  ? { ...base, use_env_variable: 'DATABASE_URL' }
  : {
      ...base,
      username: env.db.user,
      password: env.db.password,
      database: env.db.name,
      host: env.db.host,
      port: env.db.port,
    };

module.exports = {
  development: settings,
  test: settings,
  production: settings,
};