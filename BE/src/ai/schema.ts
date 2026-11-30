import { z } from "zod";

// Aksi yang boleh dikembalikan AI. Semua nilai selain ini akan dikoreksi ke "none".
export const AI_ACTIONS = [
  "propose_transaction",
  "propose_goal",
  "propose_goal_fund",
  "propose_budget",
  "none",
] as const;

export const AI_CONFIDENCE = ["high", "medium", "low"] as const;

/**
 * Kontrak OUTPUT SCHEMA respons AI.
 * Wajib lolos validasi ini sebelum disimpan ke database.
 */
export const aiResponseSchema = z.object({
  reply: z.string().trim().min(1, "reply tidak boleh kosong").max(2000),
  action: z.enum(AI_ACTIONS).catch("none"),
  confidence: z.enum(AI_CONFIDENCE).catch("medium"),
});

export type AiResponse = z.infer<typeof aiResponseSchema>;

function stripCodeFences(raw: string): string {
  return raw
    .replace(/^\s*```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .trim();
}

function extractJsonObject(raw: string): string | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  return raw.slice(start, end + 1);
}

/**
 * Parse keluaran mentah AI menjadi objek tervalidasi.
 * - Mencoba JSON utuh, lalu mengambil objek {...} pertama jika ada teks pembungkus.
 * - Jika sama sekali bukan JSON, teks diperlakukan sebagai `reply` dan tetap
 *   divalidasi lewat schema (action = none, confidence = low).
 */
export function parseAiResponse(raw: string): AiResponse {
  const cleaned = stripCodeFences(raw ?? "");

  const candidates: string[] = [cleaned];
  const extracted = extractJsonObject(cleaned);
  if (extracted && extracted !== cleaned) candidates.push(extracted);

  for (const candidate of candidates) {
    try {
      const parsed = aiResponseSchema.safeParse(JSON.parse(candidate));
      if (parsed.success) return parsed.data;
    } catch {
      // lanjut ke kandidat berikutnya
    }
  }

  return aiResponseSchema.parse({
    reply: cleaned || "Maaf, saya belum bisa memproses pesan itu.",
    action: "none",
    confidence: "low",
  });
}

/**
 * Susun objek respons tervalidasi (dipakai untuk fallback/mock) agar semua
 * pesan asisten dijamin menyimpan JSON sesuai schema.
 */
export function buildAiResponse(input: {
  reply: string;
  action?: AiResponse["action"];
  confidence?: AiResponse["confidence"];
}): AiResponse {
  return aiResponseSchema.parse({
    reply: input.reply,
    action: input.action ?? "none",
    confidence: input.confidence ?? "medium",
  });
}
