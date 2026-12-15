import { Prisma } from '../generated/prisma/client';
import { Budget } from '../types';
import { BaseRepository } from './base/BaseRepository';
import { BudgetResult, BudgetRawRow, toBudget, toBudgetResult } from './mappers/BudgetMapper';
import { toNumber } from './mappers/MapperHelpers';
import {
  CreateBudgetData,
  IBudgetRepository,
  UpdateBudgetData,
} from './interfaces/IBudgetRepository';

const pad = (value: number) => String(value).padStart(2, '0');

const monthDateRange = (month: number, year: number) => {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    start: `${year}-${pad(month)}-01`,
    end: `${year}-${pad(month)}-${pad(lastDay)}`,
  };
};

const spentSubquery = Prisma.sql`
  COALESCE((
    SELECT SUM(t.amount) FROM transactions t
    WHERE t.user_id = b.user_id
      AND t.category_id = b.category_id
      AND t.type = 'expense'
      AND (
        (b.start_date IS NOT NULL AND b.end_date IS NOT NULL
          AND t.date >= b.start_date AND t.date <= b.end_date)
        OR (b.start_date IS NULL
          AND EXTRACT(MONTH FROM t.date) = b.month
          AND EXTRACT(YEAR FROM t.date) = b.year)
      )
  ), 0) AS spent_amount
`;

/**
 * Query daftar budget memakai agregasi sql mentah karena butuh korelasi
 * (subquery SUM per kategori + periode). Semua SQL tetap terkurung di layer ini.
 */
const budgetSelect = Prisma.sql`
  SELECT b.*, c.name AS category_name, c.icon AS category_icon, ${spentSubquery}
  FROM budgets b
  LEFT JOIN categories c ON b.category_id = c.id
`;

export class BudgetRepository extends BaseRepository implements IBudgetRepository {
  async findByUser(userId: number, month?: number, year?: number): Promise<BudgetResult[]> {
    const conditions = [Prisma.sql`b.user_id = ${userId}`];
    if (month && year) {
      const range = monthDateRange(month, year);
      conditions.push(Prisma.sql`(
        (b.start_date IS NOT NULL AND b.end_date IS NOT NULL
          AND b.start_date <= ${range.end} AND b.end_date >= ${range.start})
        OR (b.start_date IS NULL AND b.month = ${month} AND b.year = ${year})
      )`);
    }

    const rows = await this.db.$queryRaw<BudgetRawRow[]>(Prisma.sql`
      ${budgetSelect}
      WHERE ${Prisma.join(conditions, ' AND ')}
      ORDER BY b.created_at DESC
    `);

    return rows.map(toBudgetResult);
  }

  async findAll(): Promise<BudgetResult[]> {
    const rows = await this.db.$queryRaw<BudgetRawRow[]>(Prisma.sql`
      SELECT b.*, c.name AS category_name, c.icon AS category_icon, u.name AS user_name,
        ${spentSubquery}
      FROM budgets b
      LEFT JOIN categories c ON b.category_id = c.id
      LEFT JOIN users u ON b.user_id = u.id
      ORDER BY b.created_at DESC
    `);

    return rows.map(toBudgetResult);
  }

  async findById(id: number): Promise<BudgetResult | null> {
    const rows = await this.db.$queryRaw<BudgetRawRow[]>(Prisma.sql`
      SELECT b.*, c.name AS category_name, c.icon AS category_icon, u.name AS user_name,
        ${spentSubquery}
      FROM budgets b
      LEFT JOIN categories c ON b.category_id = c.id
      LEFT JOIN users u ON b.user_id = u.id
      WHERE b.id = ${id}
    `);

    return rows[0] ? toBudgetResult(rows[0]) : null;
  }

  async findForCategory(
    userId: number,
    categoryId: number,
    month: number,
    year: number
  ): Promise<BudgetResult | null> {
    const range = monthDateRange(month, year);
    const rows = await this.db.$queryRaw<BudgetRawRow[]>(Prisma.sql`
      ${budgetSelect}
      WHERE b.user_id = ${userId} AND b.category_id = ${categoryId}
        AND (
          (b.start_date IS NOT NULL AND b.end_date IS NOT NULL
            AND b.start_date <= ${range.end} AND b.end_date >= ${range.start})
          OR (b.start_date IS NULL AND b.month = ${month} AND b.year = ${year})
        )
      ORDER BY b.created_at DESC
      LIMIT 1
    `);

    return rows[0] ? toBudgetResult(rows[0]) : null;
  }

  async spentForCategory(
    userId: number,
    categoryId: number,
    month: number,
    year: number
  ): Promise<number> {
    const aggregate = await this.db.transaction.aggregate({
      where: {
        userId,
        categoryId,
        type: 'expense',
        date: {
          gte: new Date(Date.UTC(year, month - 1, 1)),
          lt: new Date(Date.UTC(year, month, 1)),
        },
      },
      _sum: { amount: true },
    });

    return toNumber(aggregate._sum.amount);
  }

  async upsert(data: CreateBudgetData): Promise<Budget> {
    const periodType = data.period_type ?? 'monthly';
    const startDate = data.start_date ?? null;
    const endDate = data.end_date ?? null;

    const existing = startDate
      ? await this.db.budget.findFirst({
          where: {
            userId: data.user_id,
            categoryId: data.category_id,
            periodType,
            startDate,
          },
        })
      : await this.db.budget.findFirst({
          where: {
            userId: data.user_id,
            categoryId: data.category_id,
            periodType,
            month: data.month,
            year: data.year,
          },
        });

    if (existing) {
      const updated = await this.db.budget.update({
        where: { id: existing.id },
        data: { amount: data.amount, startDate, endDate },
      });
      return toBudget(updated);
    }

    const row = await this.db.budget.create({
      data: {
        userId: data.user_id,
        categoryId: data.category_id,
        amount: data.amount,
        month: data.month,
        year: data.year,
        periodType,
        startDate,
        endDate,
      },
    });

    return toBudget(row);
  }

  async update(id: number, data: UpdateBudgetData): Promise<Budget | null> {
    const payload: Prisma.BudgetUpdateInput = {};
    if (data.amount !== undefined) payload.amount = data.amount;
    if (data.is_active !== undefined) payload.isActive = data.is_active;
    if (Object.keys(payload).length === 0) return null;

    try {
      const row = await this.db.budget.update({ where: { id }, data: payload });
      return toBudget(row);
    } catch (error) {
      if ((error as { code?: string }).code === 'P2025') return null;
      throw error;
    }
  }

  async remove(id: number): Promise<boolean> {
    try {
      await this.db.budget.delete({ where: { id } });
      return true;
    } catch (error) {
      if ((error as { code?: string }).code === 'P2025') return false;
      throw error;
    }
  }

  countActive(userId: number): Promise<number> {
    return this.db.budget.count({ where: { userId, isActive: true } });
  }
}
