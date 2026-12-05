require('./env-loader')();

const shouldUseSSL =
  process.env.DB_SSL === 'true' ||
  process.env.DB_SSL === '1' ||
  (process.env.DATABASE_URL || '').includes('sslmode=require') ||
  (process.env.DATABASE_URL_TEST || '').includes('sslmode=require');

const commonConfig = {
  dialect: 'postgres',
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
  define: {
    timestamps: true,
    underscored: true,
  },
  // The app puts its tables (and SequelizeMeta) in DB_SCHEMA; the CLI has to look there too,
  // otherwise it would track migrations in a different schema and see everything as pending.
  dialectOptions: {
    ...(shouldUseSSL ? { ssl: { require: true, rejectUnauthorized: false } } : {}),
    ...(process.env.DB_SCHEMA ? { options: `-c search_path=${process.env.DB_SCHEMA},public` } : {}),
  },
};

module.exports = {
  development: {
    use_env_variable: 'DATABASE_URL',
    ...commonConfig,
    logging: console.log,
  },
  test: {
    use_env_variable: 'DATABASE_URL_TEST',
    ...commonConfig,
    logging: false,
  },
  production: {
    use_env_variable: 'DATABASE_URL',
    ...commonConfig,
    logging: false,
  },
};
