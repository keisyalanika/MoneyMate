export interface PasswordResetOtpRecord {
  id: number;
  email: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IPasswordResetOtpRepository {
  upsert(email: string, codeHash: string, expiresAt: Date): Promise<PasswordResetOtpRecord>;
  findByEmail(email: string): Promise<PasswordResetOtpRecord | null>;
  incrementAttempts(email: string): Promise<void>;
  remove(email: string): Promise<void>;
}
