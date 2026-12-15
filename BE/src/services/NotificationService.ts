import {
  CampaignUndoSnapshot,
  deviceTokenRepository,
  notificationRepository,
} from '../repositories';
import { sendPushToUser, sendPushToUsers } from './FcmService';

export class NotificationService {
  constructor(private readonly notifications = notificationRepository) {}

  getNotifications(userId: number) {
    return this.notifications.findByUser(userId);
  }

  async createNotification(data: { user_id: number; title: string; message?: string }) {
    const created = await this.notifications.create(data);

    void sendPushToUser(data.user_id, {
      title: data.title,
      body: data.message,
      data: { type: 'notification', notification_id: String(created.id) },
    });

    return created;
  }

  registerDevice(userId: number, token: string, platform?: string) {
    return deviceTokenRepository.upsert(userId, token, platform);
  }

  unregisterDevice(token: string) {
    return deviceTokenRepository.removeByToken(token);
  }

  markAsRead(id: number, userId: number) {
    return this.notifications.markAsRead(id, userId);
  }

  markAllAsRead(userId: number) {
    return this.notifications.markAllAsRead(userId);
  }

  deleteNotification(id: number, userId?: number) {
    return this.notifications.remove(id, userId);
  }

  countUnread(userId: number) {
    return this.notifications.countUnread(userId);
  }

  async broadcast(data: {
    admin_id: number;
    title: string;
    message?: string | null;
    type?: string;
    audience?: string;
  }) {
    const audience = data.audience || 'Semua pengguna';
    const userIds = await this.notifications.findAudienceUsers(audience);
    const campaign = await this.notifications.createCampaign({
      admin_id: data.admin_id,
      title: data.title,
      message: data.message ?? null,
      type: data.type || 'Info',
      audience,
      user_ids: userIds,
    });

    void sendPushToUsers(userIds, {
      title: data.title,
      body: data.message,
      data: { type: 'campaign', campaign_id: String(campaign.id) },
    });

    return campaign;
  }

  listCampaigns() {
    return this.notifications.listCampaigns();
  }

  deleteCampaign(id: number) {
    return this.notifications.removeCampaign(id);
  }

  snapshotCampaignForUndo(id: number) {
    return this.notifications.snapshotCampaignForUndo(id);
  }

  restoreCampaignFromSnapshot(snapshot: CampaignUndoSnapshot) {
    return this.notifications.restoreCampaignFromSnapshot(snapshot);
  }
}

export const notificationService = new NotificationService();
