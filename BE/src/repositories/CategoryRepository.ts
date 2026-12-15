import { Prisma } from '../generated/prisma/client';
import { Category, TransactionType } from '../types';
import { BaseRepository } from './base/BaseRepository';
import {
  CategoryUndoSnapshot,
  CreateCategoryData,
  ICategoryRepository,
  UpdateCategoryData,
} from './interfaces/ICategoryRepository';
import { toCategory } from './mappers/CategoryMapper';

export class CategoryRepository extends BaseRepository implements ICategoryRepository {
  async findAll(type?: TransactionType): Promise<Category[]> {
    const [rows, usageRows] = await Promise.all([
      this.db.category.findMany({
        where: type ? { type } : undefined,
        orderBy: { name: 'asc' },
      }),
      this.db.transaction.groupBy({
        by: ['categoryId'],
        where: { categoryId: { not: undefined } },
        _count: { _all: true },
      }),
    ]);

    const usageMap = new Map(
      usageRows.map((row) => [row.categoryId, row._count._all])
    );

    return rows.map((row) => toCategory(row, usageMap.get(row.id) ?? 0));
  }

  async findById(id: number): Promise<Category | null> {
    const row = await this.db.category.findUnique({ where: { id } });
    return row ? toCategory(row) : null;
  }

  async create(data: CreateCategoryData): Promise<Category> {
    const row = await this.db.category.create({
      data: { name: data.name, type: data.type, icon: data.icon ?? null },
    });
    return toCategory(row);
  }

  async update(id: number, data: UpdateCategoryData): Promise<Category | null> {
    const payload: Prisma.CategoryUpdateInput = {};
    if (data.name !== undefined) payload.name = data.name;
    if (data.type !== undefined) payload.type = data.type;
    if (data.icon !== undefined) payload.icon = data.icon;
    if (Object.keys(payload).length === 0) return null;

    try {
      const row = await this.db.category.update({ where: { id }, data: payload });
      return toCategory(row);
    } catch (error) {
      if ((error as { code?: string }).code === 'P2025') return null;
      throw error;
    }
  }

  async remove(id: number): Promise<boolean> {
    try {
      return await this.db.$transaction(async (tx) => {
        const target = await tx.category.findUnique({ where: { id } });
        if (!target) return false;

        // Kategori yang masih dipakai transaksi tidak bisa dihapus langsung
        // karena foreign key bersifat RESTRICT. Pindahkan transaksinya ke
        // kategori cadangan bertipe sama agar riwayat pengguna tidak hilang.
        const transactionCount = await tx.transaction.count({ where: { categoryId: id } });
        if (transactionCount > 0) {
          let fallback = await tx.category.findFirst({
            where: {
              id: { not: id },
              type: target.type,
              name: { contains: 'lainnya', mode: 'insensitive' },
            },
            orderBy: { id: 'asc' },
          });

          if (!fallback) {
            fallback = await tx.category.create({
              data: {
                name:
                  target.type === 'income'
                    ? 'Lainnya (Pemasukan)'
                    : 'Lainnya (Pengeluaran)',
                type: target.type,
                icon: target.icon ?? 'tag',
              },
            });
          }

          await tx.transaction.updateMany({
            where: { categoryId: id },
            data: { categoryId: fallback.id },
          });
        }

        // Anggaran yang menunjuk kategori ini ikut dihapus. Tidak dipindahkan
        // karena ada unique (user, kategori, periode) yang rawan bentrok.
        await tx.budget.deleteMany({ where: { categoryId: id } });

        await tx.category.delete({ where: { id } });
        return true;
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2025') return false;
      throw error;
    }
  }

  async restoreFromSnapshot(snapshot: CategoryUndoSnapshot): Promise<Category> {
    const idTaken = snapshot.id
      ? await this.db.category.findUnique({ where: { id: snapshot.id } })
      : null;

    const row = await this.db.category.create({
      data: {
        ...(!idTaken && snapshot.id ? { id: snapshot.id } : {}),
        name: snapshot.name,
        type: snapshot.type,
        icon: snapshot.icon ?? null,
      },
    });
    return toCategory(row);
  }
}
