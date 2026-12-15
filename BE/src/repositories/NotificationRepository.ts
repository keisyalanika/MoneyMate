import { Notification, NotificationCampaign } from '../types';
import { BaseRepository } from './base/BaseRepository';
import {
  CampaignUndoSnapshot,
  CreateCampaignData,
  CreateNotificationData,
  INotificationRepository,
} from './interfaces/INotificationRepository';
import { toNotification, toNotificationCampaign } from './mappers/NotificationMapper';

export class NotificationRepository extends BaseRepository implements INotificationRepository {
  async findByUser(userId: number): Promise<Notification[]> {
    const rows = await this.db.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return rows.map(toNotification);
  }

  async create(data: CreateNotificationData): Promise<Notification> {
    const row = await this.db.notification.create({
      data: {
        userId: data.user_id,
        title: data.title,
        message: data.message ?? null,
      },
    });
    return toNotification(row);
  }

  async markAsRead(id: number, userId: number): Promise<void> {
    await this.db.notification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });
  }

  async markAllAsRead(userId: number): Promise<void> {
    await this.db.notification.updateMany({ where: { userId }, data: { isRead: true } });
  }

  async remove(id: number, userId?: number): Promise<boolean> {
    if (userId !== undefined) {
      const result = await this.db.notification.deleteMany({ where: { id, userId } });
      return result.count > 0;
    }

    try {
      await this.db.notification.delete({ where: { id } });
      return true;
    } catch (error) {
      if ((error as { code?: string }).code === 'P2025') return false;
      throw error;
    }
  }

  countUnread(userId: number): Promise<number> {
    return this.db.notification.count({ where: { userId, isRead: false } });
  }

  async findAudienceUsers(audience: string): Promise<number[]> {
    const now = new Date();
    const since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const where: Record<string, unknown> = { role: 'student' };

    if (audience === 'Pengguna aktif') where.isActive = true;
    if (audience === 'Pengguna baru') where.createdAt = { gte: since };

    const users = await this.db.user.findMany({
      where,
      select: { id: true },
    });
    return users.map((user) => user.id);
  }

  async createCampaign(data: CreateCampaignData): Promise<NotificationCampaign> {
    return this.db.$transaction(async (tx) => {
      const campaign = await tx.notificationCampaign.create({
        data: {
          adminId: data.admin_id,
          title: data.title,
          message: data.message ?? null,
          type: data.type,
          audience: data.audience,
          recipientCount: data.user_ids.length,
        },
      });

      if (data.user_ids.length > 0) {
        await tx.notification.createMany({
          data: data.user_ids.map((userId) => ({
            userId,
            campaignId: campaign.id,
            title: data.title,
            message: data.message ?? null,
          })),
        });
      }

      return toNotificationCampaign(campaign);
    });
  }

  async listCampaigns(): Promise<NotificationCampaign[]> {
    const rows = await this.db.notificationCampaign.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map(toNotificationCampaign);
  }

  async removeCampaign(id: number): Promise<boolean> {
    try {
      await this.db.notificationCampaign.delete({ where: { id } });
      return true;
    } catch (error) {
      if ((error as { code?: string }).code === 'P2025') return false;
      throw error;
    }
  }

  async snapshotCampaignForUndo(id: number): Promise<CampaignUndoSnapshot | null> {
    const campaign = await this.db.notificationCampaign.findUnique({
      where: { id },
      include: { notifications: true },
    });
    if (!campaign) return null;

    return {
      id: campaign.id,
      adminId: campaign.adminId,
      title: campaign.title,
      message: campaign.message,
      type: campaign.type,
      audience: campaign.audience,
      recipientCount: campaign.recipientCount,
      createdAt: campaign.createdAt.toISOString(),
      notifications: campaign.notifications.map((n) => ({
        userId: n.userId,
        title: n.title,
        message: n.message,
        isRead: Boolean(n.isRead),
        createdAt: n.createdAt.toISOString(),
      })),
    };
  }

  async restoreCampaignFromSnapshot(snapshot: CampaignUndoSnapshot): Promise<NotificationCampaign> {
    return this.db.$transaction(async (tx) => {
      const idTaken = await tx.notificationCampaign.findUnique({ where: { id: snapshot.id } });
      const campaign = await tx.notificationCampaign.create({
        data: {
          ...(idTaken ? {} : { id: snapshot.id }),
          adminId: snapshot.adminId,
          title: snapshot.title,
          message: snapshot.message ?? null,
          type: snapshot.type,
          audience: snapshot.audience,
          recipientCount: snapshot.recipientCount,
          createdAt: new Date(snapshot.createdAt),
        },
      });

      const existingUserIds = new Set(
        (await tx.user.findMany({ select: { id: true } })).map((u) => u.id)
      );

      const notificationsToCreate = snapshot.notifications
        .filter((n) => existingUserIds.has(n.userId))
        .map((n) => ({
          userId: n.userId,
          campaignId: campaign.id,
          title: n.title,
          message: n.message ?? null,
          isRead: n.isRead,
          createdAt: new Date(n.createdAt),
        }));

      if (notificationsToCreate.length > 0) {
        await tx.notification.createMany({ data: notificationsToCreate });
      }

      return toNotificationCampaign(campaign);
    });
  }
}
