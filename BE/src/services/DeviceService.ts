import {
  userDeviceRepository,
  type RecordLoginInput,
  type UserDeviceRecord,
} from '../repositories/UserDeviceRepository';

export interface TrackLoginResult {
  isNewDevice: boolean;
  hadOtherDevices: boolean;
}

export class DeviceService {
  constructor(private readonly devices = userDeviceRepository) {}

  listDevices(userId: number): Promise<UserDeviceRecord[]> {
    return this.devices.listByUser(userId);
  }

  async trackLogin(userId: number, data: RecordLoginInput): Promise<TrackLoginResult> {
    const existing = await this.devices.findByDevice(userId, data.deviceId);
    const previousCount = await this.devices.countByUser(userId);

    await this.devices.upsertLogin(userId, data);

    return {
      isNewDevice: !existing,
      hadOtherDevices: previousCount > 0,
    };
  }

  removeOtherDevices(userId: number, keepDeviceId: string) {
    return this.devices.removeOthers(userId, keepDeviceId);
  }
}

export const deviceService = new DeviceService();
