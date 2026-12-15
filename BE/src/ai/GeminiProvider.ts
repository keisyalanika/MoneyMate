import { GoogleGenAI } from "@google/genai";
import { SYSTEM_PROMPT } from "./prompts";
import { TOOL_DECLARATIONS } from "./tools";

export const geminiModel = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
export const geminiFallbackModel =
  process.env.GEMINI_FALLBACK_MODEL ?? "gemini-3.1-flash-lite";

export function isGeminiEnabled(): boolean {
  return Boolean(process.env.GEMINI_API_KEY) && process.env.AI_MOCK !== "true";
}

interface HistoryItem {
  role: string;
  content: string;
}

const MAX_ATTEMPTS = 2;
// Batasi total waktu agar fallback ke mock tidak membuat pengguna menunggu lama.
const TOTAL_BUDGET_MS = 20000;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isRetryable(error: unknown): boolean {
  const err = error as { status?: number; code?: number; message?: string } | undefined;
  const status = err?.status ?? err?.code;
  const message = String(err?.message ?? "");
  if (status === 429) return true;
  if (typeof status === "number" && status >= 500) return true;
  return /high demand|unavailable|overloaded|timeout|econnreset|etimedout/i.test(message);
}

export async function runGemini(params: {
  history: HistoryItem[];
  message: string;
  onToolCall: (name: string, args: Record<string, unknown>) => Promise<unknown>;
}): Promise<{ text: string; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY belum diset");

  const ai = new GoogleGenAI({ apiKey });

  const today = new Date().toISOString().slice(0, 10);
  const systemInstruction = `${SYSTEM_PROMPT}

INFORMASI KONTEKS:
- Tanggal hari ini: ${today}.
- Saat pengguna menyebut durasi relatif (misal "6 bulan", "2 tahun"), hitung deadline dari tanggal hari ini.
- Jangan pernah membuat deadline di masa lalu.`;

  const contents: any[] = params.history
    .filter((item) => item.role === "user" || item.role === "assistant")
    .map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.content }],
    }));

  contents.push({ role: "user", parts: [{ text: params.message }] });

  let text = "";
  let usedModel = geminiModel;

  const withTimeout = <T>(promise: Promise<T>, ms = 12000): Promise<T> =>
    Promise.race([
      promise,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error("Gemini request timeout")), ms)
      ),
    ]);

  const modelCandidates = Array.from(
    new Set([geminiModel, geminiFallbackModel].filter(Boolean))
  );

  const generate = async (): Promise<any> => {
    let lastError: unknown;
    const startedAt = Date.now();

    for (const model of modelCandidates) {
      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
        if (Date.now() - startedAt > TOTAL_BUDGET_MS) break;
        try {
          const remaining = Math.max(3000, TOTAL_BUDGET_MS - (Date.now() - startedAt));
          const response = await withTimeout(
            ai.models.generateContent({
              model,
              contents,
              config: {
                systemInstruction,
                tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
                temperature: 0.4,
                maxOutputTokens: 700,
                responseMimeType: "application/json",
              },
            }),
            Math.min(12000, remaining)
          );
          usedModel = model;
          return response;
        } catch (error) {
          lastError = error;
          if (!isRetryable(error)) break;
          if (attempt < MAX_ATTEMPTS && Date.now() - startedAt < TOTAL_BUDGET_MS) {
            await delay(400 * attempt);
          }
        }
      }
    }

    throw lastError ?? new Error("Gemini request gagal");
  };

  for (let round = 0; round < 3; round += 1) {
    const response: any = await generate();

    const calls = response.functionCalls ?? [];

    if (!calls.length) {
      text = response.text ?? "";
      break;
    }

    const modelParts = response.candidates?.[0]?.content?.parts ?? [];
    contents.push({ role: "model", parts: modelParts });

    const responses: any[] = [];
    for (const call of calls) {
      const result = await params.onToolCall(
        String(call.name),
        (call.args ?? {}) as Record<string, unknown>
      );
      responses.push({
        functionResponse: { name: call.name, response: { result } },
      });
    }
    contents.push({ role: "user", parts: responses });
  }

  return { text, model: usedModel };
}
