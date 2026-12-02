import { AppError } from '../errors/AppError';
import {
  auditRepository,
  CampaignUndoSnapshot,
  categoryRepository,
  CategoryUndoSnapshot,
  notificationRepository,
  userRepository,
  UserUndoSnapshot,
} from '../repositories';
import { sanitizeAuditLog, UNDOABLE_AUDIT_ACTIONS } from '../repositories/mappers/AuditLogMapper';

export class AuditService {
  constructor(
    private readonly audits = auditRepository,
    private readonly users = userRepository,
    private readonly categories = categoryRepository,
    private readonly notifications = notificationRepository
  ) {}

  async logAction(data: {
    admin_id: number;
    action: string;
    target_table?: string;
    target_id?: number;
    description?: string;
    undo_payload?: Record<string, unknown> | null;
  }) {
    const created = await this.audits.create(data);
    return sanitizeAuditLog(created);
  }

  async getAuditLogs(filters?: { admin_id?: number; action?: string; limit?: number }) {
    const logs = await this.audits.find(filters);
    return logs.map(sanitizeAuditLog);
  }

  /**
   * Membatalkan (undo) aktivitas admin berdasarkan ID audit log dan menyimpan
   * jejak audit baru untuk tindakan undo tersebut.
   */
  async undoAction(logId: number, adminId: number) {
    const log = await this.audits.findById(logId);
    if (!log) {
      throw AppError.notFound('Log aktivitas tidak ditemukan.', 'LOG_NOT_FOUND');
    }
    if (log.undone_at) {
      throw AppError.badRequest('Aktivitas ini sudah pernah di-undo.', 'ALREADY_UNDONE');
    }
    if (!log.undo_payload || !UNDOABLE_AUDIT_ACTIONS.has(log.action)) {
      throw AppError.badRequest('Aktivitas ini tidak dapat di-undo.', 'UNDO_NOT_SUPPORTED');
    }

    const summary = await this.executeUndo(log.action, log.target_id, log.undo_payload);

    const marked = await this.audits.markUndone(logId, adminId);
    if (!marked) {
      throw AppError.badRequest('Aktivitas ini sudah pernah di-undo.', 'ALREADY_UNDONE');
    }

    const undoEntry = await this.audits.create({
      admin_id: adminId,
      action: `UNDO_${log.action}`,
      target_table: log.target_table ?? null,
      target_id: summary.targetId ?? log.target_id ?? null,
      description: `Undo log #${log.id}: ${summary.description}`,
    });

    return {
      undone_log: sanitizeAuditLog(marked),
      undo_entry: sanitizeAuditLog(undoEntry),
      message: summary.description,
    };
  }

  private async executeUndo(
    action: string,
    targetId: number | undefined,
    payload: Record<string, unknown>
  ): Promise<{ targetId?: number; description: string }> {
    switch (action) {
      case 'DELETE_USER': {
        const snapshot = payload as unknown as UserUndoSnapshot;
        const restored = await this.users.restoreFromSnapshot(snapshot);
        return {
          targetId: restored.id,
          description: `Mengembalikan akun ${restored.name} (${restored.email}) seperti sediakala`,
        };
      }
      case 'CREATE_USER': {
        const userId = Number(payload.user_id ?? targetId);
        const removed = await this.users.remove(userId);
        if (!removed) {
          throw AppError.notFound('Pengguna yang dibuat sudah tidak ditemukan.', 'USER_NOT_FOUND');
        }
        return { targetId: userId, description: `Menghapus kembali user #${userId}` };
      }
      case 'ACTIVATE_USER':
      case 'DEACTIVATE_USER': {
        const userId = Number(targetId);
        const previousActive =
          typeof payload.previous_is_active === 'boolean'
            ? payload.previous_is_active
            : action === 'DEACTIVATE_USER';
        const updated = await this.users.setActive(userId, previousActive);
        if (!updated) {
          throw AppError.notFound('Pengguna tidak ditemukan.', 'USER_NOT_FOUND');
        }
        return {
          targetId: userId,
          description: `Mengembalikan status user #${userId} menjadi ${previousActive ? 'Aktif' : 'Nonaktif'}`,
        };
      }
      case 'CREATE_CATEGORY': {
        const categoryId = Number(payload.category_id ?? targetId);
        try {
          const removed = await this.categories.remove(categoryId);
          if (!removed) {
            throw AppError.notFound('Kategori tidak ditemukan.', 'CATEGORY_NOT_FOUND');
          }
        } catch (error) {
          if (error instanceof AppError) throw error;
          throw AppError.conflict(
            'Kategori sedang dipakai oleh transaksi/anggaran sehingga tidak bisa dihapus.',
            'CATEGORY_IN_USE'
          );
        }
        return { targetId: categoryId, description: `Menghapus kembali kategori #${categoryId}` };
      }
      case 'UPDATE_CATEGORY': {
        const snap = payload as unknown as CategoryUndoSnapshot;
        const categoryId = Number(snap.id ?? targetId);
        const updated = await this.categories.update(categoryId, {
          name: snap.name,
          type: snap.type,
          icon: snap.icon,
        });
        if (!updated) {
          throw AppError.notFound('Kategori tidak ditemukan.', 'CATEGORY_NOT_FOUND');
        }
        return { targetId: categoryId, description: `Mengembalikan kategori "${snap.name}"` };
      }
      case 'DELETE_CATEGORY': {
        const snap = payload as unknown as CategoryUndoSnapshot;
        const restored = await this.categories.restoreFromSnapshot(snap);
        return { targetId: restored.id, description: `Mengembalikan kategori "${restored.name}"` };
      }
      case 'SEND_NOTIFICATION': {
        const campaignId = Number(payload.campaign_id ?? targetId);
        const removed = await this.notifications.removeCampaign(campaignId);
        if (!removed) {
          throw AppError.notFound('Riwayat notifikasi tidak ditemukan.', 'CAMPAIGN_NOT_FOUND');
        }
        return { targetId: campaignId, description: `Membatalkan notifikasi #${campaignId}` };
      }
      case 'DELETE_NOTIFICATION': {
        const snap = payload as unknown as CampaignUndoSnapshot;
        const restored = await this.notifications.restoreCampaignFromSnapshot(snap);
        return {
          targetId: restored.id,
          description: `Mengembalikan riwayat notifikasi "${restored.title}"`,
        };
      }
      default:
        throw AppError.badRequest('Aktivitas ini tidak dapat di-undo.', 'UNDO_NOT_SUPPORTED');
    }
  }
}

export const auditService = new AuditService();
