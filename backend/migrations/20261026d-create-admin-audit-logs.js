"use strict";

// Who changed which account or role, and when. Rows are never updated, only appended.
module.exports = {
  up: async (queryInterface) => {
    await queryInterface.sequelize.query(`
      CREATE TABLE IF NOT EXISTS admin_audit_logs (
        id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
        actor_id CHAR(36),
        actor_name VARCHAR(100) NOT NULL,
        action VARCHAR(60) NOT NULL,
        target_type VARCHAR(30) NOT NULL,
        target_id VARCHAR(64),
        target_label VARCHAR(255),
        details JSONB,
        ip VARCHAR(64),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await queryInterface.sequelize.query(
      `CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created ON admin_audit_logs(created_at DESC)`
    );
    await queryInterface.sequelize.query(
      `CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_action ON admin_audit_logs(action)`
    );
  },

  down: async (queryInterface) => {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS admin_audit_logs`);
  },
};
