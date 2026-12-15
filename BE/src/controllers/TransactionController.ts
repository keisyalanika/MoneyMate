import { Response } from 'express';
import { transactionService } from '../services';
import { AuthRequest } from '../middleware/authMiddleware';
import { asyncHandler } from '../middleware/asyncHandler';
import { AppError } from '../errors/AppError';
import { AppBaseResponse } from '../responses/AppBaseResponse';

const isFutureDate = (value?: string): boolean => {
  if (!value) return false;
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return false;
  const parsed = new Date(year, month - 1, day);
  if (Number.isNaN(parsed.getTime())) return false;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return parsed.getTime() > today.getTime();
};

export class TransactionController {
  constructor(private readonly transactions = transactionService) {}

  // ---- GET transactions ----
  getTransactions = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { type, search, category_id, start_date, end_date, limit, offset } = req.query;
    const user_id = req.user!.role === 'admin' ? undefined : req.user!.id;

    const list = await this.transactions.getAllTransactions({
      user_id,
      type: type as string,
      category_id: category_id ? Number(category_id) : undefined,
      search: search as string,
      start_date: start_date as string,
      end_date: end_date as string,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });

    return AppBaseResponse.success(res, list, 'Transactions retrieved successfully');
  });

  // ---- GET single transaction ----
  getTransaction = asyncHandler(async (req: AuthRequest, res: Response) => {
    const transaction = await this.transactions.getTransactionById(Number(req.params.id));
    if (
      !transaction ||
      (req.user!.role !== 'admin' && transaction.user_id !== req.user!.id)
    ) {
      throw AppError.notFound('Transaction not found', 'TRANSACTION_NOT_FOUND');
    }
    return AppBaseResponse.success(res, transaction);
  });

  // ---- CREATE transaction ----
  addTransaction = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { type, amount, category_id, category_name, name, income_source_id, date, note, receipt_image_url } =
      req.body;
    if (!amount) {
      throw AppError.badRequest('amount is required', 'VALIDATION_ERROR');
    }

    const txType = (type || 'expense').toLowerCase();
    let catId = Number(category_id);

    const resolvedCategoryId = await this.transactions.resolveCategoryId(
      category_name ? String(category_name) : undefined,
      txType
    );
    if (resolvedCategoryId) catId = resolvedCategoryId;

    if (!catId || isNaN(catId)) {
      const fallbackId = await this.transactions.resolveDefaultCategoryId(txType);
      if (fallbackId) catId = fallbackId;
    }

    if (!catId || isNaN(catId)) {
      throw AppError.badRequest(
        'Kategori transaksi tidak ditemukan. Jalankan seed kategori terlebih dahulu.',
        'CATEGORY_NOT_FOUND'
      );
    }

    const transactionDate = date || new Date().toISOString().slice(0, 10);
    if (isFutureDate(transactionDate)) {
      throw AppError.badRequest(
        'Tanggal transaksi tidak boleh melebihi hari ini.',
        'FUTURE_DATE_NOT_ALLOWED'
      );
    }

    const created = await this.transactions.createTransaction({
      user_id: req.user?.id || 2,
      type: txType,
      amount: Number(amount),
      category_id: catId,
      name: name ? String(name) : undefined,
      income_source_id,
      date: transactionDate,
      note,
      receipt_image_url,
    });

    return AppBaseResponse.created(res, created, 'Transaction created successfully');
  });

  // ---- UPDATE transaction ----
  updateTransaction = asyncHandler(async (req: AuthRequest, res: Response) => {
    const existing = await this.transactions.getTransactionById(Number(req.params.id));
    if (
      !existing ||
      (req.user!.role !== 'admin' && existing.user_id !== req.user!.id)
    ) {
      throw AppError.notFound('Transaction not found', 'TRANSACTION_NOT_FOUND');
    }

    if (req.body?.date && isFutureDate(String(req.body.date))) {
      throw AppError.badRequest(
        'Tanggal transaksi tidak boleh melebihi hari ini.',
        'FUTURE_DATE_NOT_ALLOWED'
      );
    }

    const updated = await this.transactions.updateTransaction(Number(req.params.id), req.body);
    if (!updated) {
      throw AppError.notFound('Transaction not found', 'TRANSACTION_NOT_FOUND');
    }
    return AppBaseResponse.updated(res, updated, 'Transaction updated successfully');
  });

  // ---- DELETE transaction ----
  removeTransaction = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.role === 'admin' ? undefined : req.user!.id;
    const deleted = await this.transactions.deleteTransaction(
      Number(req.params.id),
      userId
    );
    if (!deleted) {
      throw AppError.notFound('Transaction not found', 'TRANSACTION_NOT_FOUND');
    }
    return AppBaseResponse.deleted(res, 'Transaction deleted successfully');
  });

  // ---- GET monthly summary ----
  getMonthlySummary = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { month, year } = req.query;
    const now = new Date();
    const m = month ? Number(month) : now.getMonth() + 1;
    const y = year ? Number(year) : now.getFullYear();

    const summary = await this.transactions.getMonthlySummary(req.user!.id, m, y);
    return AppBaseResponse.success(res, summary);
  });
}

export const transactionController = new TransactionController();
