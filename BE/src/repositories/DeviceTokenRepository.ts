import { BaseRepository } from './base/BaseRepository';

export interface DeviceTokenRecord {
  id: number;
  userId: number;
  token: string;
  platform: string;
  createdAt: Date;
  updatedAt: Date;
}

export class DeviceTokenRepository extends BaseRepository {
  /**
   * Simpan/perbarui token FCM perangkat. Token bersifat unik global; jika token
   * yang sama berpindah pengguna, kepemilikannya dipindahkan ke user terbaru.
   */
  async upsert(userId: number, token: string, platform = 'android'): Promise<DeviceTokenRecord> {
    return this.db.deviceToken.upsert({
      where: { token },
      update: { userId, platform },
      create: { userId, token, platform },
    });
  }

  findTokensByUser(userId: number): Promise<string[]> {
    return this.db.deviceToken
      .findMany({ where: { userId }, select: { token: true } })
      .then((rows) => rows.map((row) => row.token));
  }

  async findTokensByUsers(userIds: number[]): Promise<string[]> {
    if (userIds.length === 0) return [];
    const rows = await this.db.deviceToken.findMany({
      where: { userId: { in: userIds } },
      select: { token: true },
    });
    return rows.map((row) => row.token);
  }

  async removeByToken(token: string): Promise<boolean> {
    try {
      await this.db.deviceToken.delete({ where: { token } });
      return true;
    } catch (error) {
      if ((error as { code?: string }).code === 'P2025') return false;
      throw error;
    }
  }

  async removeByTokens(tokens: string[]): Promise<void> {
    if (tokens.length === 0) return;
    await this.db.deviceToken.deleteMany({ where: { token: { in: tokens } } });
  }
}

export const deviceTokenRepository = new DeviceTokenRepository();
