import { Response } from 'express';
import { budgetService } from '../services';
import { AuthRequest } from '../middleware/authMiddleware';
import { asyncHandler } from '../middleware/asyncHandler';
import { AppError } from '../errors/AppError';
import { AppBaseResponse } from '../responses/AppBaseResponse';

export class BudgetController {
  constructor(private readonly budgets = budgetService) {}

  // ---- GET budgets ----
  getBudgets = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { month, year } = req.query;

    if (req.user!.role === 'admin') {
      const list = await this.budgets.getAllBudgets();
      return AppBaseResponse.success(res, list);
    }

    const list = await this.budgets.getBudgets(
      req.user!.id,
      month ? Number(month) : undefined,
      year ? Number(year) : undefined
    );

    return AppBaseResponse.success(res, list, 'Budgets retrieved successfully');
  });

  // ---- CREATE budget ----
  addBudget = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { category_id, amount, period_type, start_date, end_date, month, year } = req.body;
    if (!category_id || !amount) {
      throw AppError.badRequest(
        'category_id dan amount wajib diisi',
        'VALIDATION_ERROR'
      );
    }

    const created = await this.budgets.createBudget({
      user_id: req.user!.id,
      category_id,
      amount,
      period_type,
      start_date,
      end_date,
      month: month ? Number(month) : undefined,
      year: year ? Number(year) : undefined,
    });

    return AppBaseResponse.created(res, created, 'Budget created successfully');
  });

  // ---- UPDATE budget ----
  updateBudget = asyncHandler(async (req: AuthRequest, res: Response) => {
    const budgetId = Number(req.params.id);
    const existing = await this.budgets.getBudgetById(budgetId);
    if (
      !existing ||
      (req.user!.role !== 'admin' && existing.user_id !== req.user!.id)
    ) {
      throw AppError.notFound('Budget not found', 'BUDGET_NOT_FOUND');
    }

    const updated = await this.budgets.updateBudget(budgetId, req.body);
    if (!updated) {
      throw AppError.notFound('Budget not found', 'BUDGET_NOT_FOUND');
    }
    return AppBaseResponse.updated(res, updated, 'Budget updated successfully');
  });

  // ---- DELETE budget ----
  deleteBudget = asyncHandler(async (req: AuthRequest, res: Response) => {
    const budgetId = Number(req.params.id);
    const existing = await this.budgets.getBudgetById(budgetId);
    if (
      !existing ||
      (req.user!.role !== 'admin' && existing.user_id !== req.user!.id)
    ) {
      throw AppError.notFound('Budget not found', 'BUDGET_NOT_FOUND');
    }

    const deleted = await this.budgets.deleteBudget(budgetId);
    if (!deleted) {
      throw AppError.notFound('Budget not found', 'BUDGET_NOT_FOUND');
    }
    return AppBaseResponse.deleted(res, 'Budget deleted successfully');
  });

  // ---- SEND BUDGET ALERT (Admin Intervention -> User Notification) ----
  sendBudgetAlert = asyncHandler(async (req: AuthRequest, res: Response) => {
    const budgetId = Number(req.params.id);
    const { alert_type, custom_message } = req.body;

    const alert = await this.budgets.sendBudgetAlert(budgetId, alert_type, custom_message);
    if (!alert) {
      throw AppError.notFound('Budget not found', 'BUDGET_NOT_FOUND');
    }

    return AppBaseResponse.success(
      res,
      {
        user_id: alert.user_id,
        title: alert.title,
        message: alert.message,
      },
      `Pemberitahuan berhasil dikirimkan ke ${alert.user_name}`
    );
  });
}

export const budgetController = new BudgetController();
