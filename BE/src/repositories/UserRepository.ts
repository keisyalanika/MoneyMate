import { Prisma } from '../generated/prisma/client';
import { AppError } from '../errors/AppError';
import { User } from '../types';
import { BaseRepository } from './base/BaseRepository';
import {
  CreateUserData,
  IUserRepository,
  UpdateUserData,
  UserUndoSnapshot,
  UserWithBalance,
} from './interfaces/IUserRepository';
import { toNumber } from './mappers/MapperHelpers';
import { toUser, toUserWithPassword, UserWithPassword } from './mappers/UserMapper';

export class UserRepository extends BaseRepository implements IUserRepository {
  async findAll(): Promise<UserWithBalance[]> {
    const users = await this.db.user.findMany({
      orderBy: { createdAt: 'desc' },
      include: { wallets: { select: { balance: true } } },
    });

    return users.map((user) => ({
      ...toUser(user),
      saldo: user.wallets.reduce((sum, wallet) => sum + toNumber(wallet.balance), 0),
    }));
  }

  async findById(id: number): Promise<User | null> {
    const user = await this.db.user.findUnique({ where: { id } });
    return user ? toUser(user) : null;
  }

  async findByEmail(email: string): Promise<UserWithPassword | null> {
    const user = await this.db.user.findUnique({ where: { email } });
    return user ? toUserWithPassword(user) : null;
  }

  async create(data: CreateUserData): Promise<User> {
    const user = await this.db.user.create({
      data: {
        name: data.name,
        nickname: data.nickname ?? null,
        email: data.email,
        password: data.passwordHash,
        phone: data.phone ?? null,
        role: data.role ?? 'student',
      },
    });
    return toUser(user);
  }

  async update(id: number, data: UpdateUserData): Promise<User | null> {
    const payload: Prisma.UserUpdateInput = {};
    if (data.name !== undefined) payload.name = data.name;
    if (data.nickname !== undefined) payload.nickname = data.nickname;
    if (data.phone !== undefined) payload.phone = data.phone;
    if (data.avatar_url !== undefined) payload.avatarUrl = data.avatar_url;

    if (Object.keys(payload).length === 0) return null;

    try {
      const user = await this.db.user.update({ where: { id }, data: payload });
      return toUser(user);
    } catch {
      return null;
    }
  }

  async setActive(id: number, isActive: boolean): Promise<User | null> {
    try {
      const user = await this.db.user.update({ where: { id }, data: { isActive } });
      return toUser(user);
    } catch {
      return null;
    }
  }

  async setPassword(id: number, passwordHash: string): Promise<void> {
    await this.db.user.update({ where: { id }, data: { password: passwordHash } });
  }

  async remove(id: number): Promise<boolean> {
    try {
      await this.db.$transaction(async (tx) => {
        // Relasi dengan FK restrict harus dibersihkan dulu agar akun
        // benar-benar terhapus tanpa menunggu admin.
        await tx.report.deleteMany({ where: { generatedBy: id } });
        await tx.auditLog.deleteMany({ where: { adminId: id } });
        await tx.notificationCampaign.deleteMany({ where: { adminId: id } });
        await tx.user.delete({ where: { id } });
      });
      return true;
    } catch (error) {
      if ((error as { code?: string }).code === 'P2025') return false;
      throw error;
    }
  }

  async snapshotForUndo(id: number): Promise<UserUndoSnapshot | null> {
    const user = await this.db.user.findUnique({
      where: { id },
      include: {
        wallets: true,
        incomeSources: true,
        budgets: true,
        goals: true,
        goalFunds: true,
        transactions: true,
        settings: true,
      },
    });
    if (!user) return null;

    return {
      user: {
        id: user.id,
        name: user.name,
        nickname: user.nickname,
        email: user.email,
        phone: user.phone,
        password: user.password,
        avatarUrl: user.avatarUrl,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt.toISOString(),
      },
      wallets: user.wallets.map((w) => ({
        id: w.id,
        name: w.name,
        balance: toNumber(w.balance),
        currency: w.currency,
        isDefault: Boolean(w.isDefault),
        createdAt: w.createdAt.toISOString(),
      })),
      incomeSources: user.incomeSources.map((s) => ({
        id: s.id,
        sourceName: s.sourceName,
        createdAt: s.createdAt.toISOString(),
      })),
      budgets: user.budgets.map((b) => ({
        id: b.id,
        categoryId: b.categoryId,
        amount: toNumber(b.amount),
        month: b.month,
        year: b.year,
        isActive: b.isActive ?? true,
        createdAt: b.createdAt.toISOString(),
      })),
      goals: user.goals.map((g) => ({
        id: g.id,
        title: g.title,
        targetAmount: toNumber(g.targetAmount),
        currentAmount: toNumber(g.currentAmount),
        icon: g.icon,
        deadline: g.deadline ? g.deadline.toISOString().slice(0, 10) : null,
        isCompleted: Boolean(g.isCompleted),
        createdAt: g.createdAt.toISOString(),
      })),
      goalFunds: user.goalFunds.map((gf) => ({
        id: gf.id,
        goalId: gf.goalId,
        amount: toNumber(gf.amount),
        note: gf.note,
        createdAt: gf.createdAt.toISOString(),
      })),
      transactions: user.transactions.map((t) => ({
        id: t.id,
        type: t.type,
        amount: toNumber(t.amount),
        categoryId: t.categoryId,
        name: t.name,
        incomeSourceId: t.incomeSourceId,
        date: t.date.toISOString().slice(0, 10),
        note: t.note,
        receiptImageUrl: t.receiptImageUrl,
        createdAt: t.createdAt.toISOString(),
      })),
      settings: user.settings
        ? {
            currency: user.settings.currency,
            language: user.settings.language,
            theme: user.settings.theme,
            notificationEnabled: user.settings.notificationEnabled ?? true,
          }
        : null,
    };
  }

  async restoreFromSnapshot(snapshot: UserUndoSnapshot): Promise<User> {
    return this.db.$transaction(async (tx) => {
      const emailTaken = await tx.user.findUnique({ where: { email: snapshot.user.email } });
      if (emailTaken) {
        throw AppError.conflict(
          `Email ${snapshot.user.email} sudah digunakan oleh akun lain.`,
          'DUPLICATE_ENTRY'
        );
      }

      const idTaken = await tx.user.findUnique({ where: { id: snapshot.user.id } });
      const restoredUser = await tx.user.create({
        data: {
          ...(idTaken ? {} : { id: snapshot.user.id }),
          name: snapshot.user.name,
          nickname: snapshot.user.nickname ?? null,
          email: snapshot.user.email,
          phone: snapshot.user.phone ?? null,
          password: snapshot.user.password,
          avatarUrl: snapshot.user.avatarUrl ?? null,
          role: snapshot.user.role,
          isActive: snapshot.user.isActive,
          createdAt: new Date(snapshot.user.createdAt),
        },
      });
      const userId = restoredUser.id;

      if (snapshot.wallets.length > 0) {
        await tx.wallet.createMany({
          data: snapshot.wallets.map((w) => ({
            userId,
            name: w.name,
            balance: w.balance,
            currency: w.currency,
            isDefault: w.isDefault,
            createdAt: new Date(w.createdAt),
          })),
        });
      }

      const incomeSourceIdMap = new Map<number, number>();
      for (const src of snapshot.incomeSources) {
        const createdSrc = await tx.incomeSource.create({
          data: {
            userId,
            sourceName: src.sourceName,
            createdAt: new Date(src.createdAt),
          },
        });
        incomeSourceIdMap.set(src.id, createdSrc.id);
      }

      const goalIdMap = new Map<number, number>();
      for (const goal of snapshot.goals) {
        const createdGoal = await tx.goal.create({
          data: {
            userId,
            title: goal.title,
            targetAmount: goal.targetAmount,
            currentAmount: goal.currentAmount,
            icon: goal.icon ?? null,
            deadline: goal.deadline ? new Date(goal.deadline) : null,
            isCompleted: goal.isCompleted,
            createdAt: new Date(goal.createdAt),
          },
        });
        goalIdMap.set(goal.id, createdGoal.id);
      }

      const goalFundsToCreate = snapshot.goalFunds
        .map((gf) => {
          const mappedGoalId = goalIdMap.get(gf.goalId);
          if (!mappedGoalId) return null;
          return {
            goalId: mappedGoalId,
            userId,
            amount: gf.amount,
            note: gf.note ?? null,
            createdAt: new Date(gf.createdAt),
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);
      if (goalFundsToCreate.length > 0) {
        await tx.goalFund.createMany({ data: goalFundsToCreate });
      }

      const existingCategoryIds = new Set(
        (await tx.category.findMany({ select: { id: true } })).map((c) => c.id)
      );

      const budgetsToCreate = snapshot.budgets
        .filter((b) => existingCategoryIds.has(b.categoryId))
        .map((b) => ({
          userId,
          categoryId: b.categoryId,
          amount: b.amount,
          month: b.month,
          year: b.year,
          isActive: b.isActive,
          createdAt: new Date(b.createdAt),
        }));
      if (budgetsToCreate.length > 0) {
        await tx.budget.createMany({ data: budgetsToCreate });
      }

      const txToCreate = snapshot.transactions
        .filter((t) => existingCategoryIds.has(t.categoryId))
        .map((t) => ({
          userId,
          type: t.type,
          amount: t.amount,
          categoryId: t.categoryId,
          name: t.name ?? null,
          incomeSourceId:
            t.incomeSourceId != null ? incomeSourceIdMap.get(t.incomeSourceId) ?? null : null,
          date: new Date(t.date),
          note: t.note ?? null,
          receiptImageUrl: t.receiptImageUrl ?? null,
          createdAt: new Date(t.createdAt),
        }));
      if (txToCreate.length > 0) {
        await tx.transaction.createMany({ data: txToCreate });
      }

      if (snapshot.settings) {
        await tx.userSetting.create({
          data: {
            userId,
            currency: snapshot.settings.currency,
            language: snapshot.settings.language,
            theme: snapshot.settings.theme,
            notificationEnabled: snapshot.settings.notificationEnabled,
          },
        });
      }

      return toUser(restoredUser);
    });
  }

  count(): Promise<number> {
    return this.db.user.count();
  }
}
