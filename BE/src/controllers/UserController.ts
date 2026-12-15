import fs from 'fs';
import path from 'path';
import { Request, Response } from 'express';
import { del, put } from '@vercel/blob';
import { auditService, userService, walletService } from '../services';
import { AuthRequest } from '../middleware/authMiddleware';
import { asyncHandler } from '../middleware/asyncHandler';
import { AppError } from '../errors/AppError';
import { AppBaseResponse } from '../responses/AppBaseResponse';
import { UPLOADS_ROOT } from '../middleware/uploadAvatar';

const isBlobUrl = (url: string) => /^https?:\/\//i.test(url);

/** Hapus avatar lama, baik dari Vercel Blob maupun penyimpanan lokal. */
async function removeStoredAvatar(url?: string | null): Promise<void> {
  if (!url) return;

  if (isBlobUrl(url)) {
    if (!process.env.BLOB_READ_WRITE_TOKEN) return;
    await del(url).catch(() => undefined);
    return;
  }

  if (url.startsWith('/uploads/')) {
    const filePath = path.join(
      UPLOADS_ROOT,
      url.replace(/^\/+/, '').replace(/^uploads\//, '')
    );
    await fs.promises.unlink(filePath).catch(() => undefined);
  }
}

export class UserController {
  constructor(
    private readonly users = userService,
    private readonly wallets = walletService,
    private readonly audits = auditService
  ) {}

  getUsers = asyncHandler(async (_req: Request, res: Response) => {
    const users = await this.users.getAllUsers();

    return AppBaseResponse.success(
      res,
      users.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone || '-',
        role: user.role || 'student',
        saldo: Number(user.saldo) || 0,
        status: user.is_active ? 'Aktif' : 'Nonaktif',
        userId: `USR-${String(user.id).padStart(3, '0')}`,
        created_at: user.created_at,
      }))
    );
  });

  createUser = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { name, email, password, phone, saldo } = req.body;
    if (!name || !email) {
      throw AppError.badRequest('Nama dan email wajib diisi.', 'VALIDATION_ERROR');
    }

    const created = await this.users.createUser({
      name,
      email,
      password: password || 'MoneyMate123!',
      phone: phone || null,
    });

    if (req.body.is_active === false || req.body.status === 'Nonaktif') {
      await this.users.toggleUserActive(created.id, false);
    }

    if (saldo) {
      const numSaldo = typeof saldo === 'string' ? Number(saldo.replace(/\D/g, '')) : Number(saldo);
      if (!isNaN(numSaldo) && numSaldo > 0) {
        await this.wallets.createWallet({
          user_id: created.id,
          name: 'Dompet Utama',
          balance: numSaldo,
          is_default: true,
        });
      }
    }

    await this.audits.logAction({
      admin_id: req.user!.id,
      action: 'CREATE_USER',
      target_table: 'users',
      target_id: created.id,
      description: `Menambahkan pengguna ${created.name}`,
      undo_payload: { user_id: created.id },
    });

    return AppBaseResponse.created(res, created, 'Pengguna baru berhasil ditambahkan ke database');
  });

  getProfileMe = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id || 1;
    const user = await this.users.getUserById(userId);
    if (!user) {
      throw AppError.notFound('User not found', 'USER_NOT_FOUND');
    }

    const { wallets, totalBalance } = await this.wallets.getWallets(userId);

    return AppBaseResponse.success(res, {
      id: user.id,
      name: user.name,
      nickname: user.nickname || '',
      email: user.email,
      phone: user.phone || '',
      avatar_url: user.avatar_url,
      role: user.role,
      totalBalance,
      wallets,
    });
  });

  updateProfileMe = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id || 1;
    const { name, nickname, phone, avatar_url } = req.body;

    let normalizedNickname: string | null | undefined;
    if (nickname === undefined) {
      normalizedNickname = undefined;
    } else if (nickname === null) {
      normalizedNickname = null;
    } else {
      normalizedNickname = String(nickname).trim().slice(0, 100) || null;
    }

    const updated = await this.users.updateUser(userId, {
      name,
      nickname: normalizedNickname,
      phone,
      avatar_url,
    });

    return AppBaseResponse.success(res, updated, 'Profil berhasil diperbarui');
  });

  /** Simpan avatar ke Vercel Blob bila token tersedia, selain itu ke disk lokal. */
  private async storeAvatar(file: Express.Multer.File): Promise<string> {
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const buffer = await fs.promises.readFile(file.path);
      const blob = await put(`avatars/${file.filename}`, buffer, {
        access: 'public',
        contentType: file.mimetype,
        addRandomSuffix: false,
      });
      await fs.promises.unlink(file.path).catch(() => undefined);
      return blob.url;
    }

    return `/uploads/avatars/${file.filename}`;
  }

  uploadAvatar = asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.file) {
      throw AppError.badRequest('File foto wajib diunggah.', 'FILE_REQUIRED');
    }

    const userId = req.user!.id;
    const current = await this.users.getUserById(userId);
    const avatarUrl = await this.storeAvatar(req.file);

    const updated = await this.users.updateUser(userId, { avatar_url: avatarUrl });
    if (!updated) {
      throw AppError.notFound('User not found', 'USER_NOT_FOUND');
    }

    await removeStoredAvatar(current?.avatar_url);

    return AppBaseResponse.success(res, updated, 'Foto profil berhasil diperbarui');
  });

  deleteAvatar = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const current = await this.users.getUserById(userId);

    if (!current) {
      throw AppError.notFound('User not found', 'USER_NOT_FOUND');
    }

    const updated = await this.users.updateUser(userId, { avatar_url: null });
    if (!updated) {
      throw AppError.notFound('User not found', 'USER_NOT_FOUND');
    }

    await removeStoredAvatar(current.avatar_url);

    return AppBaseResponse.success(res, { ...updated, avatar_url: '' }, 'Foto profil berhasil dihapus');
  });

  deleteMe = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const deleted = await this.users.deleteUser(userId);
    if (!deleted) {
      throw AppError.notFound('User not found', 'USER_NOT_FOUND');
    }

    return AppBaseResponse.deleted(res, 'Akun dan seluruh data berhasil dihapus');
  });

  updateUserSaldo = asyncHandler(async (req: AuthRequest, res: Response) => {
    const targetUserId = Number(req.params.id);
    const { amount, action, note } = req.body;
    if (amount === undefined) {
      throw AppError.badRequest('amount is required', 'VALIDATION_ERROR');
    }

    const numAmount = Number(amount);
    let wallet;

    if (action === 'set') {
      wallet = await this.wallets.setupInitialBalance(targetUserId, numAmount);
    } else {
      const type = action === 'subtract' ? 'subtract' : 'add';
      const userWallets = await this.wallets.getWallets(targetUserId);
      const walletId = userWallets.wallets.length > 0 ? userWallets.wallets[0].id : 1;
      wallet = await this.wallets.adjustWalletBalance(targetUserId, walletId, {
        type,
        amount: numAmount,
        note: note || 'Penyesuaian saldo oleh Administrator',
      });
    }

    return AppBaseResponse.success(res, wallet, 'Saldo pengguna berhasil diperbarui');
  });
}

export const userController = new UserController();
