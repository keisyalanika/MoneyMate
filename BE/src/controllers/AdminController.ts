import { Response } from 'express';
import { auditService, notificationService, summaryService, userService } from '../services';
import { AuthRequest } from '../middleware/authMiddleware';
import { asyncHandler } from '../middleware/asyncHandler';
import { AppError } from '../errors/AppError';
import { AppBaseResponse } from '../responses/AppBaseResponse';

export class AdminController {
  constructor(
    private readonly users = userService,
    private readonly audits = auditService,
    private readonly summary = summaryService,
    private readonly notifications = notificationService
  ) {}

  // ---- GET admin dashboard ----
  getDashboard = asyncHandler(async (_req: AuthRequest, res: Response) => {
    const dashboard = await this.summary.getAdminDashboard();
    return AppBaseResponse.success(res, dashboard);
  });

  // ---- GET all users (admin) ----
  getAllUsers = asyncHandler(async (_req: AuthRequest, res: Response) => {
    const users = (await this.users.getAllUsers()).filter((user) => user.role === 'student');
    return AppBaseResponse.success(res, users);
  });

  // ---- GET user by ID (admin) ----
  getUser = asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await this.users.getUserById(Number(req.params.id));
    if (!user) {
      throw AppError.notFound('User not found', 'USER_NOT_FOUND');
    }
    return AppBaseResponse.success(res, user);
  });

  // ---- TOGGLE user active (admin) ----
  toggleUserActive = asyncHandler(async (req: AuthRequest, res: Response) => {
    const targetId = Number(req.params.id);
    const current = await this.users.getUserById(targetId);
    if (!current) {
      throw AppError.notFound('User not found', 'USER_NOT_FOUND');
    }

    const { is_active } = req.body;
    const updated = await this.users.toggleUserActive(targetId, is_active);

    await this.audits.logAction({
      admin_id: req.user!.id,
      action: is_active ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
      target_table: 'users',
      target_id: targetId,
      description: `Admin ${is_active ? 'activated' : 'deactivated'} user #${targetId}`,
      undo_payload: { previous_is_active: current.is_active === 1 },
    });

    return AppBaseResponse.updated(
      res,
      updated,
      `User ${is_active ? 'activated' : 'deactivated'} successfully`
    );
  });

  // ---- DELETE user (admin) ----
  deleteUser = asyncHandler(async (req: AuthRequest, res: Response) => {
    const targetId = Number(req.params.id);
    const snapshot = await this.users.snapshotUserForUndo(targetId);
    if (!snapshot) {
      throw AppError.notFound('User not found', 'USER_NOT_FOUND');
    }

    const deleted = await this.users.deleteUser(targetId);
    if (!deleted) {
      throw AppError.notFound('User not found', 'USER_NOT_FOUND');
    }

    await this.audits.logAction({
      admin_id: req.user!.id,
      action: 'DELETE_USER',
      target_table: 'users',
      target_id: targetId,
      description: `Admin deleted user #${targetId} (${snapshot.user.name})`,
      undo_payload: snapshot as unknown as Record<string, unknown>,
    });

    return AppBaseResponse.deleted(res, 'User deleted successfully');
  });

  // ---- GET notification campaigns ----
  getCampaigns = asyncHandler(async (_req: AuthRequest, res: Response) => {
    const list = await this.notifications.listCampaigns();
    return AppBaseResponse.success(res, list);
  });

  // ---- SEND notification campaign ----
  sendCampaign = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { title, message, type, audience } = req.body;
    if (!title) {
      throw AppError.badRequest('title is required', 'VALIDATION_ERROR');
    }

    const created = await this.notifications.broadcast({
      admin_id: req.user!.id,
      title,
      message,
      type,
      audience,
    });

    await this.audits.logAction({
      admin_id: req.user!.id,
      action: 'SEND_NOTIFICATION',
      target_table: 'notification_campaigns',
      target_id: created.id,
      description: `Mengirim notifikasi "${title}" ke ${created.audience} (${created.recipient_count} pengguna)`,
      undo_payload: { campaign_id: created.id },
    });

    return AppBaseResponse.created(res, created, 'Notifikasi berhasil dikirim');
  });

  // ---- DELETE notification campaign ----
  deleteCampaign = asyncHandler(async (req: AuthRequest, res: Response) => {
    const targetId = Number(req.params.id);
    const snapshot = await this.notifications.snapshotCampaignForUndo(targetId);
    if (!snapshot) {
      throw AppError.notFound('Notifikasi tidak ditemukan', 'CAMPAIGN_NOT_FOUND');
    }

    const deleted = await this.notifications.deleteCampaign(targetId);
    if (!deleted) {
      throw AppError.notFound('Notifikasi tidak ditemukan', 'CAMPAIGN_NOT_FOUND');
    }

    await this.audits.logAction({
      admin_id: req.user!.id,
      action: 'DELETE_NOTIFICATION',
      target_table: 'notification_campaigns',
      target_id: targetId,
      description: `Menghapus riwayat notifikasi #${targetId} (${snapshot.title})`,
      undo_payload: snapshot as unknown as Record<string, unknown>,
    });

    return AppBaseResponse.deleted(res, 'Notifikasi berhasil dihapus');
  });

  // ---- GET audit logs (admin) ----
  getAuditLogs = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { action, limit } = req.query;
    const logs = await this.audits.getAuditLogs({
      action: action as string,
      limit: limit ? Number(limit) : 100,
    });
    return AppBaseResponse.success(res, logs);
  });

  // ---- UNDO audit log (admin) ----
  undoAuditLog = asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await this.audits.undoAction(Number(req.params.id), req.user!.id);
    return AppBaseResponse.success(res, result, result.message);
  });
}

export const adminController = new AdminController();
