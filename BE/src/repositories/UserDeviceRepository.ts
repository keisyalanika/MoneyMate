import { BaseRepository } from './base/BaseRepository';

export interface UserDeviceRecord {
  id: number;
  userId: number;
  deviceId: string;
  deviceName: string | null;
  platform: string;
  ipAddress: string | null;
  lastLoginAt: Date;
  createdAt: Date;
}

export interface RecordLoginInput {
  deviceId: string;
  deviceName?: string | null;
  platform?: string;
  ipAddress?: string | null;
}

export class UserDeviceRepository extends BaseRepository {
  listByUser(userId: number): Promise<UserDeviceRecord[]> {
    return this.db.userDevice.findMany({
      where: { userId },
      orderBy: { lastLoginAt: 'desc' },
    });
  }

  findByDevice(userId: number, deviceId: string): Promise<UserDeviceRecord | null> {
    return this.db.userDevice.findUnique({
      where: { userId_deviceId: { userId, deviceId } },
    });
  }

  countByUser(userId: number): Promise<number> {
    return this.db.userDevice.count({ where: { userId } });
  }

  async upsertLogin(userId: number, data: RecordLoginInput): Promise<UserDeviceRecord> {
    return this.db.userDevice.upsert({
      where: { userId_deviceId: { userId, deviceId: data.deviceId } },
      update: {
        deviceName: data.deviceName ?? undefined,
        platform: data.platform ?? 'android',
        ipAddress: data.ipAddress ?? undefined,
        lastLoginAt: new Date(),
      },
      create: {
        userId,
        deviceId: data.deviceId,
        deviceName: data.deviceName ?? null,
        platform: data.platform ?? 'android',
        ipAddress: data.ipAddress ?? null,
      },
    });
  }

  async removeByDevice(userId: number, deviceId: string): Promise<boolean> {
    try {
      await this.db.userDevice.delete({
        where: { userId_deviceId: { userId, deviceId } },
      });
      return true;
    } catch (error) {
      if ((error as { code?: string }).code === 'P2025') return false;
      throw error;
    }
  }

  async removeOthers(userId: number, keepDeviceId: string): Promise<number> {
    const result = await this.db.userDevice.deleteMany({
      where: { userId, deviceId: { not: keepDeviceId } },
    });
    return result.count;
  }
}

export const userDeviceRepository = new UserDeviceRepository();
