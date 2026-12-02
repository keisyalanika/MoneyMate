import { Prisma } from '../generated/prisma/client';
import { AuditLog } from '../types';
import { BaseRepository } from './base/BaseRepository';
import { AuditLogFilters, CreateAuditLogData, IAuditRepository } from './interfaces/IAuditRepository';
import { toAuditLog } from './mappers/AuditLogMapper';

const auditInclude = { admin: { select: { name: true } } } satisfies Prisma.AuditLogInclude;

export class AuditRepository extends BaseRepository implements IAuditRepository {
  async create(data: CreateAuditLogData): Promise<AuditLog> {
    const row = await this.db.auditLog.create({
      data: {
        adminId: data.admin_id,
        action: data.action,
        targetTable: data.target_table ?? null,
        targetId: data.target_id ?? null,
        description: data.description ?? null,
        undoPayload: data.undo_payload
          ? (data.undo_payload as Prisma.InputJsonValue)
          : Prisma.JsonNull,
      },
      include: auditInclude,
    });
    return toAuditLog(row);
  }

  async find(filters?: AuditLogFilters): Promise<AuditLog[]> {
    const where: Prisma.AuditLogWhereInput = {};
    if (filters?.admin_id) where.adminId = filters.admin_id;
    if (filters?.action) where.action = { contains: filters.action };

    const rows = await this.db.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: filters?.limit,
      include: auditInclude,
    });
    return rows.map(toAuditLog);
  }

  async findById(id: number): Promise<AuditLog | null> {
    const row = await this.db.auditLog.findUnique({
      where: { id },
      include: auditInclude,
    });
    return row ? toAuditLog(row) : null;
  }

  async markUndone(id: number, adminId: number): Promise<AuditLog | null> {
    const updated = await this.db.auditLog.updateMany({
      where: { id, undoneAt: null },
      data: { undoneAt: new Date(), undoneBy: adminId },
    });
    if (updated.count === 0) return null;
    return this.findById(id);
  }
}
