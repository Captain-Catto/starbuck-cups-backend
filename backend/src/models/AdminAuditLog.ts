import { DataTypes, Model, Sequelize } from "sequelize";

export interface AdminAuditLogAttributes {
  id: string;
  actorId?: string | null;
  actorName: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  targetLabel?: string | null;
  details?: Record<string, unknown> | null;
  ip?: string | null;
  createdAt: Date;
}

export type AdminAuditLogCreationAttributes = Omit<AdminAuditLogAttributes, "id" | "createdAt"> & {
  id?: string;
};

export class AdminAuditLog
  extends Model<AdminAuditLogAttributes, AdminAuditLogCreationAttributes>
  implements AdminAuditLogAttributes
{
  declare id: string;
  declare actorId?: string | null;
  declare actorName: string;
  declare action: string;
  declare targetType: string;
  declare targetId?: string | null;
  declare targetLabel?: string | null;
  declare details?: Record<string, unknown> | null;
  declare ip?: string | null;
  declare createdAt: Date;
}

export const AdminAuditLogModel = (sequelize: Sequelize) => {
  AdminAuditLog.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      actorId: { type: DataTypes.CHAR(36), allowNull: true, field: "actor_id" },
      actorName: { type: DataTypes.STRING(100), allowNull: false, field: "actor_name" },
      action: { type: DataTypes.STRING(60), allowNull: false },
      targetType: { type: DataTypes.STRING(30), allowNull: false, field: "target_type" },
      targetId: { type: DataTypes.STRING(64), allowNull: true, field: "target_id" },
      targetLabel: { type: DataTypes.STRING(255), allowNull: true, field: "target_label" },
      details: { type: DataTypes.JSONB, allowNull: true },
      ip: { type: DataTypes.STRING(64), allowNull: true },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: "created_at" },
    },
    { sequelize, tableName: "admin_audit_logs", timestamps: true, updatedAt: false }
  );
  return AdminAuditLog;
};
