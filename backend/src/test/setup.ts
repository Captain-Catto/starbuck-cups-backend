// Safe defaults so importing config/middleware modules never needs a real .env, and no test
// ever talks to the production Redis.
process.env.NODE_ENV = process.env.NODE_ENV || "test";
process.env.REDIS_ENABLED = "false";
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || "test-access-secret";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "test-refresh-secret";
