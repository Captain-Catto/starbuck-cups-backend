// uuid 14 ships ESM only and jest runs CommonJS; sequelize only needs v1/v4/validate here.
const { randomUUID } = require("crypto");

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

module.exports = {
  v1: () => randomUUID(),
  v4: () => randomUUID(),
  validate: (value) => typeof value === "string" && UUID_PATTERN.test(value),
};
