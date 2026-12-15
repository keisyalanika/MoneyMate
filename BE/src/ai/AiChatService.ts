import { aiChatRepository, type ProposalRecord } from "../repositories/AiChatRepository";
import { isGeminiEnabled, runGemini } from "./GeminiProvider";
import { WRITE_TOOLS, executeReadTool, executeWriteTool, findExplicitCategoryName, guessCategoryName } from "./tools";
import { AppError } from "../errors/AppError";
import { validatePromptSecurity, anonymizePromptData } from "./security";
import { parseAiResponse, buildAiResponse, type AiResponse } from "./schema";
import { budgetService, goalService, transactionService } from "../services";

const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const buckets = new Map<number, number[]>();

interface MockPendingIntent {
  kind: "budget";
  amount?: number;
  categoryName?: string;
  updatedAt: number;
}

interface PendingBudgetAction {
  args: Record<string, unknown>;
  updatedAt: number;
}

const PENDING_TTL_MS = 10 * 60 * 1000;
const pendingMockIntents = new Map<number, MockPendingIntent>();
const pendingBudgetActions = new Map<number, PendingBudgetAction>();

const AFFIRM_PATTERN =
  /^(ya|iya|y|yap|yoi|ok|oke|okay|okey|boleh|setuju|siap|sip|betul|benar|buat|buatkan|bikin|gas|lanjut|silakan|mau|yes)\b/i;
const NEGATIVE_PATTERN =
  /^(tidak|nggak|gak|ga|jangan|batal|belum|no|nope|skip|engga)\b/i;

function checkRateLimit(userId: number) {
  const now = Date.now();
  const recent = (buckets.get(userId) ?? []).filter((time) => now - time < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    throw new AppError(
      "Batas 20 pesan per jam tercapai. Coba lagi nanti.",
      429,
      "RATE_LIMITED"
    );
  }
  recent.push(now);
  buckets.set(userId, recent);
}

function parseAmount(text: string): number | null {
  const lowered = text.toLowerCase().replace(/\./g, "");

  const juta = lowered.match(/(\d+(?:[.,]\d+)?)\s*(juta|jt)/);
  if (juta) return Math.round(Number(juta[1].replace(",", ".")) * 1_000_000);

  const ribu = lowered.match(/(\d+(?:[.,]\d+)?)\s*(ribu|rb|k)\b/);
  if (ribu) return Math.round(Number(ribu[1].replace(",", ".")) * 1_000);

  const plain = lowered.match(/(\d{3,})/);
  if (plain) return Number(plain[1]);

  return null;
}

const GOAL_TITLE_HINTS: Array<{ keywords: string[]; title: string }> = [
  { keywords: ["laptop", "komputer", "notebook", "pc"], title: "Laptop Baru" },
  { keywords: ["iphone"], title: "iPhone Baru" },
  { keywords: ["hp", "handphone", "smartphone", "ponsel"], title: "Smartphone Baru" },
  { keywords: ["motor", "motorcycle"], title: "Motor Baru" },
  { keywords: ["mobil", "car"], title: "Mobil Baru" },
  { keywords: ["rumah", "kos", "hunian"], title: "Rumah / Hunian" },
  { keywords: ["kamera"], title: "Kamera Baru" },
  { keywords: ["liburan", "wisata", "travel"], title: "Dana Liburan" },
  { keywords: ["nikah", "menikah", "pernikahan"], title: "Dana Pernikahan" },
  { keywords: ["darurat"], title: "Dana Darurat" },
  { keywords: ["bisnis", "usaha", "modal"], title: "Modal Usaha/Bisnis" },
  { keywords: ["kuliah", "sekolah", "pendidikan", "kursus"], title: "Dana Pendidikan" },
  { keywords: ["buku"], title: "Dana Buku & Alat Tulis" },
  { keywords: ["gadget"], title: "Gadget Baru" },
  { keywords: ["gaming", "konsol"], title: "Perangkat Gaming" },
];

function extractGoalTitle(message: string): string {
  const lowered = message.toLowerCase();
  for (const hint of GOAL_TITLE_HINTS) {
    if (hint.keywords.some((keyword) => lowered.includes(keyword))) return hint.title;
  }

  const cleaned = message
    .replace(/\b(buatkan|buat|bikin|goal|target|nabung|tabung|beli|untuk|dana|saya|aku|mau|ingin)\b/gi, " ")
    .replace(/\d+(?:[.,]\d+)?\s*(?:juta|jt|ribu|rb|k)\b/gi, " ")
    .replace(/\d+\s*(?:bulan|tahun|hari)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "Target baru";
  const title = cleaned.slice(0, 60);
  return title.charAt(0).toUpperCase() + title.slice(1);
}

function parseGoalDeadline(message: string): string | undefined {
  const now = new Date();
  const deadline = new Date(now);

  const months = message.match(/(\d+)\s*bulan/i);
  if (months) {
    deadline.setMonth(deadline.getMonth() + Number(months[1]));
    return deadline.toISOString().slice(0, 10);
  }

  const years = message.match(/(\d+)\s*tahun/i);
  if (years) {
    deadline.setFullYear(deadline.getFullYear() + Number(years[1]));
    return deadline.toISOString().slice(0, 10);
  }

  const days = message.match(/(\d+)\s*hari/i);
  if (days) {
    deadline.setDate(deadline.getDate() + Number(days[1]));
    return deadline.toISOString().slice(0, 10);
  }

  return undefined;
}

function formatRupiah(value: number) {
  return `Rp ${value.toLocaleString("id-ID")}`;
}

function formatBudgetDate(value: unknown): string {
  const text = String(value ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return "";
  const date = new Date(`${text}T00:00:00.000Z`);
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function describeBudgetPeriod(payload: Record<string, unknown>): string {
  const type = String(payload.period_type ?? "monthly");
  const start = formatBudgetDate(payload.start_date);
  const end = formatBudgetDate(payload.end_date);
  if (type === "weekly") {
    return start && end ? `mingguan (${start} – ${end})` : "mingguan";
  }
  if (type === "custom") {
    return start && end ? `periode ${start} – ${end}` : "periode tertentu";
  }
  return "bulan ini";
}

function describeBudgetRecommendation(args: Record<string, unknown>): string {
  const amount = Number(args.amount);
  const category = String(args.category_name ?? "").trim();
  const target = category ? `budget ${category}` : "budget";
  return `Rekomendasiku: ${target} sekitar ${formatRupiah(amount)} untuk ${describeBudgetPeriod(args)}.`;
}

/** Deteksi periode dari pesan pengguna untuk jalur non-Gemini (mock). */
function deriveBudgetPeriodArgs(message: string): Record<string, unknown> {
  const text = message.toLowerCase();
  const now = new Date();
  const startDate = now.toISOString().slice(0, 10);
  const plusDays = (days: number) => {
    const date = new Date(now);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  };

  const weeks = text.match(/(\d+)\s*minggu/);
  if (weeks) {
    return {
      period_type: "weekly",
      start_date: startDate,
      end_date: plusDays(Number(weeks[1]) * 7 - 1),
    };
  }
  const days = text.match(/(\d+)\s*hari/);
  if (days) {
    return {
      period_type: "custom",
      start_date: startDate,
      end_date: plusDays(Number(days[1]) - 1),
    };
  }
  if (/minggu|weekly/.test(text)) {
    return { period_type: "weekly", start_date: startDate, end_date: plusDays(6) };
  }
  return { period_type: "monthly" };
}

function describeProposal(proposal: ProposalRecord): string {
  const payload = proposal.payload;

  if (proposal.tool_name === "propose_transaction") {
    const type = payload.type === "income" ? "pemasukan" : "pengeluaran";
    return `Saya siapkan usulan ${type} ${formatRupiah(Number(payload.amount))}${
      payload.note ? ` (${payload.note})` : ""
    }. Konfirmasi dulu ya.`;
  }
  if (proposal.tool_name === "propose_goal") {
    return `Saya siapkan goal "${payload.title}" dengan target ${formatRupiah(
      Number(payload.target_amount)
    )}. Konfirmasi untuk menyimpan.`;
  }
  if (proposal.tool_name === "propose_goal_fund") {
    return `Saya siapkan setoran ${formatRupiah(Number(payload.amount))} ke goal yang dipilih. Konfirmasi dulu.`;
  }
  if (proposal.tool_name === "propose_budget") {
    return `Saya siapkan budget ${formatRupiah(Number(payload.amount))} untuk kategori tersebut (${describeBudgetPeriod(
      payload
    )}). Konfirmasi dulu.`;
  }
  return "Saya siapkan usulan aksi. Konfirmasi dulu ya.";
}

function proposalAction(proposals: ProposalRecord[]): AiResponse["action"] {
  switch (proposals[0]?.tool_name) {
    case "propose_transaction":
    case "propose_goal":
    case "propose_goal_fund":
    case "propose_budget":
      return proposals[0].tool_name;
    default:
      return "none";
  }
}

interface ChatInput {
  message: string;
  conversationId?: number;
}

export class AiChatService {
  constructor(private readonly repo = aiChatRepository) {}

  async chat(userId: number, input: ChatInput) {
    const message = input.message.trim();
    if (!message) throw AppError.badRequest("Pesan tidak boleh kosong.", "VALIDATION_ERROR");
    if (message.length > 1000) throw AppError.badRequest("Pesan terlalu panjang.", "VALIDATION_ERROR");

    // Keamanan: filter prompt injection
    validatePromptSecurity(message);

    // Anonimisasi data PII sebelum masuk ke LLM
    const safeMessage = anonymizePromptData(message);

    checkRateLimit(userId);

    const conversationId = await this.repo.getOrCreateConversation(
      userId,
      input.conversationId,
      message.slice(0, 60)
    );

    const history = await this.repo.recentMessages(conversationId, 12);
    await this.repo.addMessage(conversationId, "user", message);

    const proposals: ProposalRecord[] = [];
    let reply = "";
    let model = "mock";
    let structured: AiResponse | null = null;
    let pendingHandled = false;

    // Tahap konfirmasi percakapan: usulan budget baru ditampilkan setelah user setuju.
    const storedPending = pendingBudgetActions.get(conversationId);
    if (storedPending && Date.now() - storedPending.updatedAt >= PENDING_TTL_MS) {
      pendingBudgetActions.delete(conversationId);
    }
    if (storedPending && Date.now() - storedPending.updatedAt < PENDING_TTL_MS) {
      const trimmed = message.trim();
      const statedAmount = parseAmount(message);
      const pendingAmount = Number(storedPending.args.amount);
      const amountChanged =
        statedAmount !== null &&
        Number.isFinite(pendingAmount) &&
        statedAmount !== pendingAmount;

      if (AFFIRM_PATTERN.test(trimmed) && !amountChanged) {
        pendingBudgetActions.delete(conversationId);
        try {
          const proposal = await executeWriteTool("propose_budget", userId, storedPending.args);
          proposals.push(proposal);
          reply = "Siap! Ini usulan budget-nya. Silakan konfirmasi di kartu bawah ya.";
        } catch {
          reply = "Maaf, budget itu belum bisa dibuat. Coba sebutkan kategori dan nominalnya lagi ya.";
        }
        pendingHandled = true;
      } else if (NEGATIVE_PATTERN.test(trimmed)) {
        pendingBudgetActions.delete(conversationId);
        reply = "Oke, budget tidak jadi dibuat. Kalau mau diubah kategori atau nominalnya, bilang saja ya.";
        pendingHandled = true;
      } else {
        pendingBudgetActions.delete(conversationId);
      }
    }

    if (!pendingHandled && isGeminiEnabled()) {
      const started = Date.now();
      let deferredBudgetArgs: Record<string, unknown> | null = null;
      try {
        const result = await runGemini({
          history: history.map((row) => ({ role: row.role, content: row.content })),
          message: safeMessage,
          onToolCall: async (name, args) => {
            const finalArgs: Record<string, unknown> = { ...args };

            // Jaga agar nominal budget tidak diubah/dikonversi oleh model.
            if (name === "propose_budget") {
              const lastUserWithAmount = [...history]
                .reverse()
                .find(
                  (row) =>
                    row.role === "user" && parseAmount(row.content) !== null
                );
              const referenceAmount = lastUserWithAmount
                ? parseAmount(lastUserWithAmount.content)
                : null;
              const statedAmount = parseAmount(message) ?? referenceAmount;
              if (statedAmount && Number(finalArgs.amount) !== statedAmount) {
                finalArgs.amount = statedAmount;
              }

              const lastAssistant = [...history]
                .reverse()
                .find((row) => row.role === "assistant");
              const awaitingConfirmation = Boolean(
                lastAssistant &&
                  lastAssistant.content.includes("?") &&
                  /(buat|buatkan|rekomendasi|budget)/i.test(lastAssistant.content)
              );
              const userConfirmed =
                awaitingConfirmation && AFFIRM_PATTERN.test(message.trim());

              if (!userConfirmed) {
                // Jangan langsung buat usulan: tanya dulu ke pengguna.
                pendingBudgetActions.set(conversationId, {
                  args: finalArgs,
                  updatedAt: Date.now(),
                });
                deferredBudgetArgs = finalArgs;
                return {
                  proposal_created: false,
                  deferred: true,
                  instruction:
                    "Usulan budget BELUM dibuat. Beri jawaban/rekomendasi singkat lalu tanyakan apakah pengguna mau dibuatkan budget ini. Jangan bilang sudah tersimpan/dibuat.",
                };
              }

              pendingBudgetActions.delete(conversationId);
            }

            if (WRITE_TOOLS.has(name)) {
              const proposal = await executeWriteTool(name, userId, finalArgs);
              proposals.push(proposal);
              return {
                proposal_created: true,
                proposal_id: proposal.id,
                summary: describeProposal(proposal),
              };
            }
            return executeReadTool(name, userId, finalArgs);
          },
        });
        model = result.model;
        // Validasi OUTPUT SCHEMA AI (JSON) sebelum disimpan.
        structured = parseAiResponse(result.text);
        reply = structured.reply;

        if (deferredBudgetArgs) {
          // Selalu pakai nominal yang benar-benar akan diusulkan agar teks AI
          // dan kartu konfirmasi tidak berbeda.
          const recommendation = describeBudgetRecommendation(deferredBudgetArgs);
          reply = `${recommendation} Mau aku buatkan budget sesuai rekomendasi ini?`;
        }

        await this.repo.logUsage({
          userId,
          model,
          latencyMs: Date.now() - started,
        });
      } catch (error) {
        console.warn("[AI] Gemini gagal, fallback ke mock:", (error as Error).message);
      }
    }

    // Jaring pengaman: bila model menjawab seolah sudah membuat usulan tetapi
    // tidak benar-benar memanggil tool, buat usulan secara deterministik agar
    // kartu konfirmasi dan pesan balasan selalu sinkron.
    if (!pendingHandled && proposals.length === 0 && reply) {
      try {
        const text = message.toLowerCase();
        const amount = parseAmount(message);
        const wantsBudget = /budget|anggaran/.test(text);
        const wantsGoal = /goal|target|nabung|tabung/.test(text);
        const wantsTransaction =
          /catat|pengeluaran|pemasukan|beli|bayar|gaji|masuk|makan|minum|kopi|jajan|transport|ojek|bensin|belanja|tagihan|nonton|obat|kantin/.test(
            text
          ) && !wantsGoal && !wantsBudget;
        const budgetCreate = /buat|bikin|atur|set|pasang|tambah|tetapkan|rencanakan|kasih/.test(text);

        if (wantsBudget && budgetCreate && amount !== null) {
          const categoryName = await findExplicitCategoryName(message, "expense");
          if (categoryName) {
            const budgetArgs = {
              amount,
              category_name: categoryName,
              ...deriveBudgetPeriodArgs(message),
            };
            pendingBudgetActions.set(conversationId, {
              args: budgetArgs,
              updatedAt: Date.now(),
            });
            reply = `${describeBudgetRecommendation(budgetArgs)} Mau aku buatkan budget sesuai rekomendasi ini?`;
          }
        } else if (wantsGoal && amount !== null) {
          const proposal = await executeWriteTool("propose_goal", userId, {
            title: extractGoalTitle(message),
            target_amount: amount,
            deadline: parseGoalDeadline(message),
          });
          proposals.push(proposal);
          reply = describeProposal(proposal);
        } else if (wantsTransaction && amount !== null) {
          const type = /pemasukan|gaji|masuk|terima/.test(text) ? "income" : "expense";
          const categoryName = await guessCategoryName(message, type);
          const proposal = await executeWriteTool("propose_transaction", userId, {
            type,
            amount,
            category_name: categoryName,
          });
          proposals.push(proposal);
          reply = describeProposal(proposal);
        }
      } catch (fallbackError) {
        console.warn(
          "[AI] Gagal menyiapkan usulan fallback:",
          (fallbackError as Error).message
        );
      }
    }

    if (!reply && !pendingHandled) {
      reply = await this.mockReply(userId, message, proposals, {
        conversationId,
        history: history.map((row) => ({ role: row.role, content: row.content })),
      });
    }

    if (!reply && proposals.length > 0) reply = describeProposal(proposals[0]);

    // Pastikan semua pesan asisten tersimpan sebagai JSON tervalidasi.
    const finalResponse = buildAiResponse({
      reply,
      action:
        proposals.length > 0
          ? proposalAction(proposals)
          : (structured?.action ?? "none"),
      confidence: structured?.confidence ?? "medium",
    });

    await this.repo.addMessage(
      conversationId,
      "assistant",
      finalResponse.reply,
      undefined,
      undefined,
      finalResponse
    );

    return {
      conversation_id: conversationId,
      reply: finalResponse.reply,
      action: finalResponse.action,
      confidence: finalResponse.confidence,
      structured: finalResponse,
      proposal: proposals[0] ?? null,
      model,
    };
  }

  private async mockReply(
    userId: number,
    message: string,
    proposals: ProposalRecord[],
    ctx?: {
      conversationId: number;
      history: Array<{ role: string; content: string }>;
    }
  ): Promise<string> {
    const text = message.toLowerCase();
    const amount = parseAmount(message);
    const conversationId = ctx?.conversationId;

    const activePending =
      conversationId != null ? pendingMockIntents.get(conversationId) : undefined;
    const pending =
      activePending && Date.now() - activePending.updatedAt < PENDING_TTL_MS
        ? activePending
        : undefined;
    if (activePending && !pending && conversationId != null) {
      pendingMockIntents.delete(conversationId);
    }

    const savePending = (intent: Omit<MockPendingIntent, "updatedAt">) => {
      if (conversationId != null) {
        pendingMockIntents.set(conversationId, { ...intent, updatedAt: Date.now() });
      }
    };
    const clearPending = () => {
      if (conversationId != null) pendingMockIntents.delete(conversationId);
    };

    // Tawarkan rekomendasi dulu; usulan baru dibuat setelah pengguna setuju.
    const offerBudgetConfirmation = async (
      amountValue: number,
      categoryName: string
    ): Promise<string> => {
      const budgetArgs = {
        amount: amountValue,
        category_name: categoryName,
        ...deriveBudgetPeriodArgs(message),
      };
      if (conversationId != null) {
        pendingBudgetActions.set(conversationId, {
          args: budgetArgs,
          updatedAt: Date.now(),
        });
        return `${describeBudgetRecommendation(budgetArgs)} Mau aku buatkan budget sesuai rekomendasi ini?`;
      }
      const proposal = await executeWriteTool("propose_budget", userId, budgetArgs);
      proposals.push(proposal);
      return describeProposal(proposal);
    };

    // Lanjutan percakapan: lengkapi data budget yang sebelumnya ditanyakan.
    if (pending?.kind === "budget") {
      const categoryName =
        pending.categoryName ?? (await findExplicitCategoryName(message, "expense"));
      const resolvedAmount = pending.amount ?? amount ?? undefined;

      if (!resolvedAmount) {
        savePending({ kind: "budget", categoryName });
        return "Oke, budget-nya berapa ya? Contoh: 200rb.";
      }

      if (!categoryName) {
        savePending({ kind: "budget", amount: resolvedAmount });
        return `Budget ${formatRupiah(resolvedAmount)} untuk kategori apa? Contoh: Makanan & Minuman, Transportasi, atau Belanja.`;
      }

      try {
        clearPending();
        return await offerBudgetConfirmation(resolvedAmount, categoryName);
      } catch {
        clearPending();
        return "Aku belum bisa membuat budget itu. Coba sebutkan kategori dan nominalnya lagi ya.";
      }
    }

    const wantsBudget = /budget|anggaran/.test(text);
    const budgetCreate = /buat|bikin|atur|set|pasang|tambah|tetapkan|rencanakan|kasih/.test(text);
    const wantsGoal = /goal|target|nabung|tabung/.test(text);
    const wantsTransaction =
      /catat|pengeluaran|pemasukan|beli|bayar|gaji|masuk|makan|minum|kopi|jajan|transport|ojek|bensin|belanja|tagihan|nonton|obat|kantin/.test(
        text
      ) && !wantsGoal && !wantsBudget;

    if (wantsBudget && (budgetCreate || amount !== null)) {
      const categoryName = await findExplicitCategoryName(message, "expense");

      if (amount !== null && categoryName) {
        try {
          return await offerBudgetConfirmation(amount, categoryName);
        } catch {
          return "Aku belum bisa membuat budget itu. Coba sebutkan kategori dan nominalnya lagi ya.";
        }
      }

      if (amount !== null && !categoryName) {
        savePending({ kind: "budget", amount });
        return `Budget ${formatRupiah(amount)} untuk kategori apa? Contoh: Makanan & Minuman, Transportasi, atau Belanja.`;
      }

      if (amount === null && categoryName) {
        savePending({ kind: "budget", categoryName });
        return `Berapa nominal budget untuk ${categoryName}? Contoh: 200rb.`;
      }

      savePending({ kind: "budget" });
      return "Boleh! Budget untuk kategori apa dan berapa nominalnya? Contoh: \"budget makanan 200rb\".";
    }

    if (wantsBudget) {
      const budgets = (await executeReadTool("get_budgets", userId, {})) as any[];
      if (!budgets.length) {
        return "Kamu belum punya budget bulan ini. Mau aku bantu buat? Sebutkan kategori dan nominalnya ya.";
      }
      const lines = budgets
        .slice(0, 4)
        .map(
          (item) =>
            `• ${item.category}: ${formatRupiah(item.spent)} / ${formatRupiah(item.amount)} (${item.percentage}%)`
        )
        .join("\n");
      return `Ini budget kamu bulan ini:\n${lines}\n\nMau atur budget baru? Sebutkan kategori dan nominalnya.`;
    }

    if (wantsGoal) {
      if (amount !== null) {
        try {
          const proposal = await executeWriteTool("propose_goal", userId, {
            title: extractGoalTitle(message),
            target_amount: amount,
            deadline: parseGoalDeadline(message),
          });
          proposals.push(proposal);
          return describeProposal(proposal);
        } catch {
          return "Target goal-nya belum jelas. Sebutkan nama target dan nominalnya ya.";
        }
      }
      return "Boleh! Goal-nya untuk apa dan target nominalnya berapa? Contoh: \"goal laptop 8 juta\".";
    }

    if (wantsTransaction) {
      if (amount === null) {
        return "Siap, transaksinya berapa nominalnya? Contoh: \"makan siang 25rb\".";
      }
      const type = /pemasukan|gaji|masuk|terima/.test(text) ? "income" : "expense";
      try {
        const categoryName = await guessCategoryName(message, type);
        const proposal = await executeWriteTool("propose_transaction", userId, {
          type,
          amount,
          category_name: categoryName,
        });
        proposals.push(proposal);
        return describeProposal(proposal);
      } catch {
        return "Nominal atau kategorinya belum jelas. Bisa sebutkan lagi, misal “makan siang 25rb”?";
      }
    }

    if (/kategori terbesar|paling besar|paling boros|top kategori|boros apa/.test(text)) {
      const rows = (await executeReadTool("get_top_categories", userId, {
        days: 30,
      })) as any[];
      if (!rows.length) return "Belum ada pengeluaran tercatat dalam 30 hari terakhir.";
      const lines = rows
        .slice(0, 5)
        .map((item, index) => `${index + 1}. ${item.category}: ${formatRupiah(item.total)}`)
        .join("\n");
      return `Kategori pengeluaran terbesar kamu 30 hari terakhir:\n${lines}\n\nMau aku bantu atur budget untuk salah satunya?`;
    }

    if (/goal|target/.test(text) && /lihat|daftar|status|progres|progress/.test(text)) {
      const goals = (await executeReadTool("get_goals", userId, {})) as any[];
      if (!goals.length) return "Kamu belum punya goal. Mau aku bantu buatkan? Contoh: \"goal laptop 8 juta\".";
      const lines = goals
        .slice(0, 5)
        .map(
          (item) =>
            `• ${item.title}: ${formatRupiah(item.current)} / ${formatRupiah(item.target)}${item.completed ? " (selesai)" : ""}`
        )
        .join("\n");
      return `Progres goal kamu:\n${lines}`;
    }

    if (/saldo|ringkasan|berapa|sisa|pengeluaran|pemasukan/.test(text)) {
      const summary: any = await executeReadTool("get_finance_summary", userId, {});
      return [
        `Saldo kamu saat ini ${formatRupiah(summary.total_balance)}.`,
        `Pemasukan ${formatRupiah(summary.total_income)}, pengeluaran ${formatRupiah(summary.total_expense)}.`,
        `Budget aktif: ${summary.active_budgets}, goal aktif: ${summary.active_goals}.`,
        "Mau lihat kategori terbesar atau atur budget?",
      ].join("\n");
    }

    if (/^(ya|iya|ok|oke|boleh|lanjut|siap)\b/.test(text)) {
      return "Siap! Mau lanjut apa nih: catat transaksi, atur budget, atau cek goal?";
    }

    return [
      "Halo! Aku Mate, asisten keuanganmu.",
      "Aku bisa bantu:",
      "• mencatat transaksi (contoh: “makan siang 25rb”)",
      "• mengatur budget (contoh: “budget makanan 200rb”)",
      "• membuat goal (contoh: “goal laptop 8 juta”)",
      "• cek saldo, budget, dan kategori paling boros",
      "Mau mulai dari mana?",
    ].join("\n");
  }

  async confirmAction(userId: number, proposalId: number) {
    const proposal = await this.repo.findProposal(proposalId, userId);
    if (!proposal) throw AppError.notFound("Usulan tidak ditemukan.", "PROPOSAL_NOT_FOUND");
    if (proposal.status === "confirmed") {
      return { proposal_id: proposal.id, status: "confirmed" };
    }
    if (proposal.status !== "pending") {
      throw AppError.badRequest("Usulan ini sudah diproses.", "PROPOSAL_NOT_PENDING");
    }
    if (new Date(proposal.expires_at).getTime() < Date.now()) {
      await this.repo.updateProposalStatus(proposal.id, "expired");
      throw AppError.badRequest("Usulan sudah kedaluwarsa.", "PROPOSAL_EXPIRED");
    }

    const payload = proposal.payload;
    let result: unknown;

    switch (proposal.tool_name) {
      case "propose_transaction":
        result = await transactionService.createTransaction({
          user_id: userId,
          type: String(payload.type),
          amount: Number(payload.amount),
          category_id: Number(payload.category_id),
          date: String(payload.date ?? new Date().toISOString().slice(0, 10)),
          note: payload.note ? String(payload.note) : undefined,
        });
        break;

      case "propose_goal":
        result = await goalService.createGoal({
          user_id: userId,
          title: String(payload.title),
          target_amount: Number(payload.target_amount),
          deadline: payload.deadline ? String(payload.deadline) : undefined,
        });
        break;

      case "propose_goal_fund":
        result = await goalService.addFund({
          goal_id: Number(payload.goal_id),
          user_id: userId,
          amount: Number(payload.amount),
          note: payload.note ? String(payload.note) : undefined,
        });
        break;

      case "propose_budget":
        result = await budgetService.createBudget({
          user_id: userId,
          category_id: Number(payload.category_id),
          amount: Number(payload.amount),
          period_type: payload.period_type ? String(payload.period_type) : undefined,
          start_date: payload.start_date ? String(payload.start_date) : undefined,
          end_date: payload.end_date ? String(payload.end_date) : undefined,
          month: payload.month ? Number(payload.month) : undefined,
          year: payload.year ? Number(payload.year) : undefined,
        });
        break;

      default:
        throw AppError.badRequest("Jenis usulan tidak dikenal.", "UNKNOWN_PROPOSAL");
    }

    await this.repo.updateProposalStatus(proposal.id, "confirmed");
    return { proposal_id: proposal.id, status: "confirmed", result };
  }

  async cancelAction(userId: number, proposalId: number) {
    const proposal = await this.repo.findProposal(proposalId, userId);
    if (!proposal) throw AppError.notFound("Usulan tidak ditemukan.", "PROPOSAL_NOT_FOUND");
    if (proposal.status === "pending") {
      await this.repo.updateProposalStatus(proposal.id, "cancelled");
    }
    return { proposal_id: proposal.id, status: "cancelled" };
  }

  listConversations(userId: number) {
    return this.repo.listConversations(userId);
  }

  async getConversation(userId: number, conversationId: number) {
    const messages = await this.repo.getMessages(conversationId, userId);
    if (messages.length === 0) {
      throw AppError.notFound("Percakapan tidak ditemukan.", "CONVERSATION_NOT_FOUND");
    }
    return { conversation_id: conversationId, messages };
  }
}

export const aiChatService = new AiChatService();
