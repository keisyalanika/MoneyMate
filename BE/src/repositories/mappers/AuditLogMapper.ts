import { AuditLog } from '../../types';
import { nullable } from './MapperHelpers';

export const UNDOABLE_AUDIT_ACTIONS = new Set([
  'ACTIVATE_USER',
  'DEACTIVATE_USER',
  'CREATE_USER',
  'DELETE_USER',
  'CREATE_CATEGORY',
  'UPDATE_CATEGORY',
  'DELETE_CATEGORY',
  'SEND_NOTIFICATION',
  'DELETE_NOTIFICATION',
]);

export interface AuditLogRow {
  id: number;
  adminId: number;
  action: string;
  targetTable: string | null;
  targetId: number | null;
  description: string | null;
  undoPayload: unknown;
  undoneAt: Date | null;
  undoneBy: number | null;
  createdAt: Date;
  admin?: { name: string } | null;
}

export const toAuditLog = (row: AuditLogRow): AuditLog => {
  const undoPayload =
    row.undoPayload && typeof row.undoPayload === 'object' && !Array.isArray(row.undoPayload)
      ? (row.undoPayload as Record<string, unknown>)
      : null;

  return {
    id: row.id,
    admin_id: row.adminId,
    action: row.action,
    target_table: nullable(row.targetTable),
    target_id: nullable(row.targetId),
    description: nullable(row.description),
    undo_payload: undoPayload,
    undone_at: row.undoneAt ?? null,
    undone_by: row.undoneBy ?? null,
    can_undo: Boolean(!row.undoneAt && undoPayload && UNDOABLE_AUDIT_ACTIONS.has(row.action)),
    created_at: row.createdAt,
    admin_name: nullable(row.admin?.name),
  };
};

export const sanitizeAuditLog = (log: AuditLog): AuditLog => {
  const { undo_payload: _hidden, ...publicFields } = log;
  return publicFields;
};
