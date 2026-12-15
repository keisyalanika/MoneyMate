import bcrypt from 'bcryptjs';
import { passwordResetOtpRepository } from '../repositories';
import { AppError } from '../errors/AppError';

const OTP_TTL_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

/**
 * Menyimpan & memverifikasi OTP reset password di database.
 * Aman untuk serverless karena tidak bergantung pada memori proses.
 */
export class OtpService {
  constructor(private readonly otps = passwordResetOtpRepository) {}

  async save(email: string, otp: string): Promise<void> {
    const codeHash = await bcrypt.hash(otp, 10);
    await this.otps.upsert(email, codeHash, new Date(Date.now() + OTP_TTL_MS));
  }

  async verify(email: string, otp: string): Promise<void> {
    const record = await this.otps.findByEmail(email);

    if (!record) {
      throw AppError.badRequest(
        'Kode OTP tidak ditemukan atau sudah kedaluwarsa. Silakan minta kode baru.',
        'OTP_NOT_FOUND'
      );
    }

    if (Date.now() > record.expiresAt.getTime()) {
      await this.otps.remove(email);
      throw AppError.badRequest(
        'Kode OTP telah kedaluwarsa. Silakan minta kode baru.',
        'OTP_EXPIRED'
      );
    }

    if (record.attempts >= MAX_ATTEMPTS) {
      await this.otps.remove(email);
      throw AppError.badRequest(
        'Terlalu banyak percobaan. Silakan minta kode OTP baru.',
        'OTP_TOO_MANY_ATTEMPTS'
      );
    }

    const isMatch = await bcrypt.compare(otp.trim(), record.codeHash);
    if (!isMatch) {
      await this.otps.incrementAttempts(email);
      throw AppError.badRequest('Kode OTP yang Anda masukkan salah', 'OTP_INVALID');
    }
  }

  clear(email: string): Promise<void> {
    return this.otps.remove(email);
  }
}

export const otpService = new OtpService();
