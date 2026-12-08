
require('dotenv').config();

const databaseConfig = {
  client: 'pg',

  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME || 'medical_connect_ethiopia',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
  },

  pool: {
    min: 2,
    max: 10,
  },

  migrations: {
    directory: './migrations',
    tableName: 'knex_migrations',
  },

  seeds: {
    directory: './seeds',
  },
};

module.exports = {
  development: databaseConfig,
  test: databaseConfig,
  production: databaseConfig,
};
