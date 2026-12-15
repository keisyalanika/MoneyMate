import { BaseRepository } from './base/BaseRepository';
import {
  IPasswordResetOtpRepository,
  PasswordResetOtpRecord,
} from './interfaces/IPasswordResetOtpRepository';

interface PasswordResetOtpRow {
  id: number;
  email: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  createdAt: Date;
  updatedAt: Date;
}

const toRecord = (row: PasswordResetOtpRow): PasswordResetOtpRecord => ({
  id: row.id,
  email: row.email,
  codeHash: row.codeHash,
  expiresAt: row.expiresAt,
  attempts: row.attempts,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

export class PasswordResetOtpRepository
  extends BaseRepository
  implements IPasswordResetOtpRepository
{
  async upsert(
    email: string,
    codeHash: string,
    expiresAt: Date
  ): Promise<PasswordResetOtpRecord> {
    const row = await this.db.passwordResetOtp.upsert({
      where: { email },
      update: { codeHash, expiresAt, attempts: 0 },
      create: { email, codeHash, expiresAt },
    });
    return toRecord(row);
  }

  async findByEmail(email: string): Promise<PasswordResetOtpRecord | null> {
    const row = await this.db.passwordResetOtp.findUnique({ where: { email } });
    return row ? toRecord(row) : null;
  }

  async incrementAttempts(email: string): Promise<void> {
    await this.db.passwordResetOtp
      .update({
        where: { email },
        data: { attempts: { increment: 1 } },
      })
      .catch(() => undefined);
  }

  async remove(email: string): Promise<void> {
    await this.db.passwordResetOtp.deleteMany({ where: { email } });
  }
}
