import { budgetRepository, notificationRepository } from '../repositories';

const toDateOnly = (value?: string | Date | null): Date | null => {
  if (!value) return null;
  if (value instanceof Date) {
    return new Date(`${value.toISOString().slice(0, 10)}T00:00:00.000Z`);
  }
  const text = String(value).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  return new Date(`${text}T00:00:00.000Z`);
};

export interface CreateBudgetInput {
  user_id: number;
  category_id: number;
  amount: number;
  period_type?: string;
  start_date?: string | Date | null;
  end_date?: string | Date | null;
  month?: number;
  year?: number;
}

export class BudgetService {
  constructor(
    private readonly budgets = budgetRepository,
    private readonly notifications = notificationRepository
  ) {}

  getBudgets(userId: number, month?: number, year?: number) {
    return this.budgets.findByUser(userId, month, year);
  }

  getAllBudgets() {
    return this.budgets.findAll();
  }

  getBudgetById(id: number) {
    return this.budgets.findById(id);
  }

  async createBudget(data: CreateBudgetInput) {
    const now = new Date();
    const periodType = ['monthly', 'weekly', 'custom'].includes(data.period_type ?? '')
      ? (data.period_type as string)
      : 'monthly';

    let start = toDateOnly(data.start_date);
    let end = toDateOnly(data.end_date);

    if (!start && periodType === 'monthly' && data.month && data.year) {
      start = new Date(Date.UTC(data.year, data.month - 1, 1));
    }
    if (!start) {
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    }

    if (periodType === 'monthly') {
      end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0));
    } else if (periodType === 'weekly') {
      if (!end) {
        end = new Date(start);
        end.setUTCDate(end.getUTCDate() + 6);
      }
    } else if (!end || end < start) {
      end = start;
    }

    return this.budgets.upsert({
      user_id: data.user_id,
      category_id: data.category_id,
      amount: data.amount,
      month: start.getUTCMonth() + 1,
      year: start.getUTCFullYear(),
      period_type: periodType,
      start_date: start,
      end_date: end,
    });
  }

  updateBudget(id: number, data: { amount?: number; is_active?: boolean }) {
    return this.budgets.update(id, data);
  }

  deleteBudget(id: number) {
    return this.budgets.remove(id);
  }

  countActiveBudgets(userId: number) {
    return this.budgets.countActive(userId);
  }

  /** Kirim peringatan/apresiasi admin ke pemilik budget. */
  async sendBudgetAlert(budgetId: number, alertType?: string, customMessage?: string) {
    const budget = await this.budgets.findById(budgetId);
    if (!budget) return null;

    const isWarning = alertType === 'warning';
    const title = isWarning
      ? 'Peringatan Anggaran dari Admin'
      : 'Apresiasi Keuangan dari Admin';
    const message =
      customMessage ||
      (isWarning
        ? `Pengeluaran Anda untuk kategori ${budget.category_name || 'ini'} sudah mendekati atau melebihi limit anggaran. Mohon evaluasi pengeluaran Anda.`
        : `Pengeluaran Anda untuk kategori ${budget.category_name || 'ini'} terkontrol dengan sangat baik! Terus pertahankan kedisiplinan keuangan Anda.`);

    await this.notifications.create({
      user_id: budget.user_id,
      title,
      message,
    });

    return {
      user_id: budget.user_id,
      user_name: budget.user_name || 'mahasiswa',
      title,
      message,
    };
  }
}

export const budgetService = new BudgetService();
