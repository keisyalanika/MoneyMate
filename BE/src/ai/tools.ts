import { Type } from "@google/genai";
import { budgetService, goalService, summaryService, transactionService, walletService } from "../services";
import { aiChatRepository } from "../repositories/AiChatRepository";
import { categoryRepository } from "../repositories";
import { AppError } from "../errors/AppError";
import type { Category, TransactionType } from "../types";

export const WRITE_TOOLS = new Set([
  "propose_transaction",
  "propose_goal",
  "propose_goal_fund",
  "propose_budget",
]);

export const TOOL_DECLARATIONS: any[] = [
  {
    name: "get_finance_summary",
    description: "Ringkasan keuangan pengguna: total saldo, pemasukan, pengeluaran, jumlah budget aktif, dan goal aktif.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "list_recent_transactions",
    description: "Ambil transaksi terakhir pengguna.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        limit: { type: Type.NUMBER, description: "Jumlah transaksi (maks 20), default 10" },
      },
    },
  },
  {
    name: "get_budgets",
    description: "Daftar budget pengguna beserta terpakai dan persentasenya.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        month: { type: Type.NUMBER },
        year: { type: Type.NUMBER },
      },
    },
  },
  {
    name: "get_goals",
    description: "Daftar target/goal tabungan pengguna beserta progres.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "get_top_categories",
    description: "Kategori pengeluaran terbesar pengguna dalam N hari terakhir.",
    parameters: {
      type: Type.OBJECT,
      properties: { days: { type: Type.NUMBER, description: "Default 30" } },
    },
  },
  {
    name: "get_categories",
    description:
      "Daftar kategori transaksi yang tersedia (id, nama, tipe). Pakai ini untuk memastikan nama kategori yang benar sebelum mengusulkan transaksi atau budget. Jangan menebak ID kategori.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        type: {
          type: Type.STRING,
          enum: ["expense", "income"],
          description: "Filter tipe kategori (opsional)",
        },
      },
    },
  },
  {
    name: "propose_transaction",
    description: "Usulkan pencatatan transaksi. Tidak menyimpan sebelum dikonfirmasi pengguna.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        type: { type: Type.STRING, enum: ["income", "expense"] },
        amount: { type: Type.NUMBER, description: "Nominal rupiah tanpa titik" },
        category_id: { type: Type.NUMBER, description: "ID kategori (opsional jika category_name diisi)" },
        category_name: { type: Type.STRING, description: "Nama kategori, contoh: Makanan & Minuman, Transportasi" },
        note: { type: Type.STRING },
        date: { type: Type.STRING, description: "YYYY-MM-DD, default hari ini" },
      },
      required: ["type", "amount"],
    },
  },
  {
    name: "propose_goal",
    description: "Usulkan pembuatan target tabungan baru. Tidak menyimpan sebelum dikonfirmasi.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        target_amount: { type: Type.NUMBER },
        deadline: { type: Type.STRING, description: "YYYY-MM-DD (opsional)" },
      },
      required: ["title", "target_amount"],
    },
  },
  {
    name: "propose_goal_fund",
    description: "Usulkan setoran dana ke goal yang sudah ada. Tidak menyimpan sebelum dikonfirmasi.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        goal_id: { type: Type.NUMBER },
        amount: { type: Type.NUMBER },
        note: { type: Type.STRING },
      },
      required: ["goal_id", "amount"],
    },
  },
  {
    name: "propose_budget",
    description:
      "Usulkan pembuatan/perubahan budget kategori dengan periode fleksibel (bulanan, mingguan, atau custom rentang tanggal). Tidak menyimpan sebelum dikonfirmasi pengguna. Gunakan category_name (nama kategori), bukan ID; panggil get_categories bila perlu memastikan nama kategori. Untuk periode mingguan/custom, isi period_type dan start_date/end_date (atau duration_days).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        category_id: { type: Type.NUMBER, description: "ID kategori (opsional jika category_name diisi)" },
        category_name: { type: Type.STRING, description: "Nama kategori, contoh: Makanan & Minuman" },
        amount: { type: Type.NUMBER, description: "Nominal budget rupiah" },
        period_type: {
          type: Type.STRING,
          description: "Periode anggaran: 'monthly' (bulan), 'weekly' (minggu), atau 'custom' (rentang tanggal). Default 'monthly'.",
        },
        start_date: { type: Type.STRING, description: "Tanggal mulai format YYYY-MM-DD (untuk mingguan/custom)" },
        end_date: { type: Type.STRING, description: "Tanggal selesai format YYYY-MM-DD (opsional untuk custom)" },
        duration_days: { type: Type.NUMBER, description: "Jumlah hari periode (untuk custom/mingguan), mis. 7 untuk seminggu" },
        month: { type: Type.NUMBER, description: "Bulan 1-12 (default bulan ini, dipakai untuk bulanan)" },
        year: { type: Type.NUMBER, description: "Tahun (default tahun ini, dipakai untuk bulanan)" },
      },
      required: ["amount"],
    },
  },
];

function numberArg(value: unknown): number | undefined {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function dateOnlyArg(value: unknown): string | undefined {
  const text = String(value ?? "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : undefined;
}

function addDays(dateStr: string, days: number): string {
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * Catatan transaksi dari AI sebaiknya ringkas. Jika isinya masih berupa prompt
 * mentah pengguna (mis. "coba catat dong ..."), jangan disimpan apa adanya.
 */
const NOTE_PROMPT_PATTERN = /\b(coba|tolong|mohon|bantu|catat|catet|catatkan|please|dong)\b/i;

function summarizeTransactionNote(raw: unknown): string | undefined {
  const text = String(raw ?? "").replace(/\s+/g, " ").trim();
  if (!text) return undefined;
  if (text.length > 60) return undefined;
  if (NOTE_PROMPT_PATTERN.test(text)) return undefined;
  return text;
}

/**
 * Cari category_id dari category_name. Model bahasa tidak boleh menebak ID,
 * jadi pencocokan dilakukan di server memakai kategori yang benar-benar ada.
 */
async function resolveCategoryId(
  args: Record<string, unknown>,
  type: TransactionType
): Promise<number | undefined> {
  const directId = numberArg(args.category_id);
  if (directId) return directId;

  const categoryName = String(args.category_name ?? "").trim();
  if (!categoryName) return undefined;

  const list = await categoryRepository.findAll(type);
  if (list.length === 0) return undefined;

  const lowered = categoryName.toLowerCase();
  const exact = list.find((item) => item.name.toLowerCase() === lowered);
  if (exact) return exact.id;

  const partial =
    list.find((item) => item.name.toLowerCase().includes(lowered)) ??
    list.find((item) => lowered.includes(item.name.toLowerCase()));
  if (partial) return partial.id;

  const token = list.find((item) =>
    item.name
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .some((part) => part.length > 2 && lowered.includes(part))
  );
  if (token) return token.id;

  const fallback = list.find((item) => item.name.toLowerCase().includes("lain"));
  return (fallback ?? list[0]).id;
}

const CATEGORY_SYNONYMS: Record<string, string[]> = {
  makanan: ["makan", "minum", "kopi", "jajan", "kantin", "resto"],
  transportasi: ["transport", "ojek", "bensin", "bus", "grab", "gojek", "parkir"],
  belanja: ["belanja", "supermarket", "baju", "sepatu"],
  tagihan: ["tagihan", "listrik", "kuota", "internet", "air"],
  pendidikan: ["pendidikan", "buku", "kursus", "kuliah", "sekolah"],
  hiburan: ["hiburan", "nonton", "game", "musik", "streaming"],
  kesehatan: ["kesehatan", "obat", "dokter", "medis"],
  laundry: ["laundry", "cuci"],
  gaji: ["gaji", "upah", "honor"],
  freelance: ["freelance", "proyek"],
  beasiswa: ["beasiswa"],
  investasi: ["investasi", "saham", "reksadana"],
};

function matchCategoryFromText(text: string, list: Category[]): Category | undefined {
  const lowered = text.toLowerCase();

  for (const category of list) {
    const name = category.name.toLowerCase();
    for (const [target, words] of Object.entries(CATEGORY_SYNONYMS)) {
      if (name.includes(target) && words.some((word) => lowered.includes(word))) {
        return category;
      }
    }
  }

  const direct = list.find((category) => lowered.includes(category.name.toLowerCase()));
  if (direct) return direct;

  return list.find((category) =>
    category.name
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .some((token) => token.length > 2 && lowered.includes(token))
  );
}

/** Cari kategori yang disebut eksplisit oleh pengguna (tanpa fallback). */
export async function findExplicitCategoryName(
  text: string,
  type: TransactionType = "expense"
): Promise<string | undefined> {
  const list = await categoryRepository.findAll(type);
  return matchCategoryFromText(text, list)?.name;
}

/** Tebak nama kategori dari teks bebas, memakai kategori yang benar-benar ada di DB. */
export async function guessCategoryName(
  text: string,
  type: TransactionType = "expense"
): Promise<string | undefined> {
  const list = await categoryRepository.findAll(type);
  if (list.length === 0) return undefined;
  const matched = matchCategoryFromText(text, list);
  if (matched) return matched.name;
  const fallback = list.find((category) => category.name.toLowerCase().includes("lain"));
  return (fallback ?? list[0]).name;
}

export async function executeReadTool(
  name: string,
  userId: number,
  args: Record<string, unknown>
): Promise<unknown> {
  switch (name) {
    case "get_finance_summary": {
      const [summary, wallets] = await Promise.all([
        summaryService.getUserSummary(userId),
        walletService.getWallets(userId),
      ]);
      return {
        total_balance: wallets.totalBalance,
        total_income: summary.totalIncome,
        total_expense: summary.totalExpense,
        active_budgets: summary.activeBudgetsCount,
        active_goals: summary.activeGoalsCount,
      };
    }

    case "list_recent_transactions": {
      const limit = Math.min(Math.max(numberArg(args.limit) ?? 10, 1), 20);
      const rows = await transactionService.getAllTransactions({
        user_id: userId,
        limit,
      } as never);
      return rows.map((row: any) => ({
        id: row.id,
        type: row.type,
        amount: Number(row.amount),
        category: row.category_name ?? null,
        date: row.date,
        note: row.note ?? null,
      }));
    }

    case "get_budgets": {
      const now = new Date();
      const month = numberArg(args.month) ?? now.getMonth() + 1;
      const year = numberArg(args.year) ?? now.getFullYear();
      const rows = await budgetService.getBudgets(userId, month, year);
      return rows.map((row: any) => ({
        category: row.category_name ?? null,
        amount: Number(row.amount),
        spent: Number(row.spent_amount ?? 0),
        percentage: row.percentage ?? 0,
        month: row.month,
        year: row.year,
      }));
    }

    case "get_goals": {
      const rows = await goalService.getGoals(userId);
      return rows.map((row: any) => ({
        id: row.id,
        title: row.title,
        target: Number(row.target_amount),
        current: Number(row.current_amount),
        completed: Boolean(row.is_completed),
        deadline: row.deadline ?? null,
      }));
    }

    case "get_top_categories": {
      const days = Math.min(Math.max(numberArg(args.days) ?? 30, 1), 180);
      const start = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      const rows = await transactionService.getAllTransactions({
        user_id: userId,
        type: "expense",
        start_date: start,
        limit: 500,
      } as never);

      const totals = new Map<string, number>();
      for (const row of rows as any[]) {
        const key = row.category_name ?? "Lainnya";
        totals.set(key, (totals.get(key) ?? 0) + Number(row.amount));
      }

      return Array.from(totals.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 7)
        .map(([category, total]) => ({ category, total }));
    }

    case "get_categories": {
      const requested = String(args.type ?? "").toLowerCase();
      const types: TransactionType[] =
        requested === "income" || requested === "expense"
          ? [requested as TransactionType]
          : ["expense", "income"];
      const result: Array<{ id: number; name: string; type: TransactionType }> = [];
      for (const type of types) {
        const list = await categoryRepository.findAll(type);
        for (const category of list) {
          result.push({ id: category.id, name: category.name, type });
        }
      }
      return result;
    }

    default:
      throw AppError.badRequest(`Tool tidak dikenal: ${name}`, "UNKNOWN_TOOL");
  }
}

export async function executeWriteTool(
  name: string,
  userId: number,
  args: Record<string, unknown>
) {
  const payload: Record<string, unknown> = { ...args };

  if (name === "propose_transaction") {
    const amount = numberArg(args.amount);
    const type = String(args.type ?? "");
    if (!amount || amount <= 0) throw AppError.badRequest("Nominal transaksi tidak valid.", "INVALID_AMOUNT");
    if (type !== "income" && type !== "expense") {
      throw AppError.badRequest("Tipe transaksi harus income atau expense.", "INVALID_TYPE");
    }

    let categoryId = await resolveCategoryId(args, type as TransactionType);

    if (!categoryId) {
      throw AppError.badRequest(
        "Kategori transaksi belum jelas. Sebutkan kategorinya, misal Makanan & Minuman.",
        "INVALID_CATEGORY"
      );
    }
    payload.amount = amount;
    payload.category_id = categoryId;
    payload.type = type as TransactionType;
    payload.date = String(args.date ?? new Date().toISOString().slice(0, 10));
    payload.category_name =
      (await categoryRepository.findById(categoryId))?.name ??
      String(args.category_name ?? "");

    const note = summarizeTransactionNote(args.note);
    if (note) {
      payload.note = note;
    } else {
      delete payload.note;
    }
  }

  if (name === "propose_goal") {
    const amount = numberArg(args.target_amount);
    if (!amount || amount <= 0) throw AppError.badRequest("Target goal tidak valid.", "INVALID_TARGET");
    payload.target_amount = amount;
    payload.title = String(args.title ?? "Target baru");

    const rawDeadline = String(args.deadline ?? "").trim();
    const parsedDeadline = rawDeadline ? new Date(rawDeadline) : null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (parsedDeadline && !Number.isNaN(parsedDeadline.getTime()) && parsedDeadline >= today) {
      payload.deadline = rawDeadline;
    } else {
      delete payload.deadline;
    }
  }

  if (name === "propose_goal_fund") {
    const amount = numberArg(args.amount);
    const goalId = numberArg(args.goal_id);
    if (!amount || amount <= 0) throw AppError.badRequest("Nominal setoran tidak valid.", "INVALID_AMOUNT");
    if (!goalId) throw AppError.badRequest("Goal belum dipilih.", "INVALID_GOAL");
    payload.amount = amount;
    payload.goal_id = goalId;
  }

  if (name === "propose_budget") {
    const amount = numberArg(args.amount);
    if (!amount || amount <= 0) throw AppError.badRequest("Nominal budget tidak valid.", "INVALID_AMOUNT");
    const categoryId = await resolveCategoryId(args, "expense");
    if (!categoryId) {
      throw AppError.badRequest("Kategori budget belum dipilih.", "INVALID_CATEGORY");
    }

    const now = new Date();
    const requestedPeriod = String(args.period_type ?? "monthly").toLowerCase();
    const periodType = ["monthly", "weekly", "custom"].includes(requestedPeriod)
      ? requestedPeriod
      : "monthly";
    const durationDays = numberArg(args.duration_days);

    let startDate = dateOnlyArg(args.start_date);
    let endDate = dateOnlyArg(args.end_date);

    if (!startDate && periodType === "monthly") {
      const month = numberArg(args.month) ?? now.getUTCMonth() + 1;
      const year = numberArg(args.year) ?? now.getUTCFullYear();
      startDate = `${year}-${String(month).padStart(2, "0")}-01`;
    }
    if (!startDate) startDate = now.toISOString().slice(0, 10);

    const start = new Date(`${startDate}T00:00:00.000Z`);
    if (periodType === "monthly") {
      endDate = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0))
        .toISOString()
        .slice(0, 10);
    } else if (periodType === "weekly") {
      if (!endDate) endDate = addDays(startDate, Math.max(1, durationDays ?? 7) - 1);
    } else {
      if (!endDate && durationDays) endDate = addDays(startDate, Math.max(1, durationDays) - 1);
      if (!endDate) endDate = startDate;
    }

    payload.amount = amount;
    payload.category_id = categoryId;
    payload.period_type = periodType;
    payload.start_date = startDate;
    payload.end_date = endDate;
    payload.month = start.getUTCMonth() + 1;
    payload.year = start.getUTCFullYear();
    payload.category_name =
      (await categoryRepository.findById(categoryId))?.name ??
      String(args.category_name ?? "");
  }

  return aiChatRepository.createProposal(userId, name, payload);
}
