require('dotenv').config();

const toInt = (value, fallback) => {
  const parsed = parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const baseConnection = () => {
  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    };
  }

  return {
    host: process.env.DB_HOST || 'localhost',
    port: toInt(process.env.DB_PORT, 5432),
    database: process.env.DB_NAME || 'medical_connect_ethiopia',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {}),
  };
};

const buildConfig = ({ database, url } = {}) => ({
  client: 'pg',
  connection: url
    ? { connectionString: url, ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false }
    : { ...baseConnection(), ...(database ? { database } : {}) },
  pool: {
    min: toInt(process.env.DB_POOL_MIN, 2),
    max: toInt(process.env.DB_POOL_MAX, 10),
    acquireTimeoutMillis: 30000,
    idleTimeoutMillis: 30000,
  },
  migrations: {
    directory: './migrations',
    tableName: 'knex_migrations',
  },
  seeds: {
    directory: './seeds',
  },
});

module.exports = {
  development: buildConfig(),
  test: buildConfig({
    url: process.env.TEST_DATABASE_URL || undefined,
    database: process.env.TEST_DATABASE_URL ? undefined : process.env.DB_NAME,
  }),
  production: buildConfig(),
};
