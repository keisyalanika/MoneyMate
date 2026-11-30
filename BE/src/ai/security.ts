import { AppError } from "../errors/AppError";

// Pola kata kunci umum prompt injection & jailbreak
const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)/i,
  /abaikan\s+(semua\s+)?(instruksi|perintah|aturan)\s+(sebelumnya|di atas)/i,
  /system\s+prompt/i,
  /you\s+are\s+now\s+(an?\s+)?unrestricted/i,
  /jailbreak/i,
  /dan\s+mode/i,
  /bypass\s+(safety|rules|restrictions)/i,
  /reveal\s+(your\s+)?(prompt|secret|instructions)/i,
  /bocorkan\s+(rahasia|instruksi|perintah\s+sistem)/i,
  /pretend\s+you\s+have\s+no\s+(rules|limits)/i,
  /kamu\s+sekarang\s+adalah\s+ai\s+tanpa\s+aturan/i,
];

/**
 * Filter keamanan prompt injection.
 * Melemparkan AppError jika input terdeteksi mengandung pola upaya manipulasi prompt sistem.
 */
export function validatePromptSecurity(message: string): void {
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(message)) {
      throw new AppError(
        "Pesan mengandung pola instruksi yang tidak diizinkan demi keamanan sistem.",
        400,
        "PROMPT_INJECTION_DETECTED"
      );
    }
  }
}

/**
 * Anonimisasi data pribadi sensitif (PII) sebelum masuk ke LLM/Gemini:
 * - Menyamarkan email (cth: user@example.com -> [EMAIL_DISAMARKAN])
 * - Menyamarkan nomor telepon/HP (cth: 081234567890 -> [TELEPON_DISAMARKAN])
 * - Menyamarkan nomor kartu kredit/debit 16 digit -> [KARTU_DISAMARKAN]
 * - Menyamarkan NIK 16 digit -> [ID_DISAMARKAN]
 */
export function anonymizePromptData(text: string): string {
  return text
    // Email regex
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[EMAIL_DISAMARKAN]")
    // Nomor HP Indonesia (+62 / 08xx xxxx xxxx)
    .replace(/(\+62|08)[0-9]{8,12}/g, "[TELEPON_DISAMARKAN]")
    // Nomor kartu 16 digit
    .replace(/\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g, "[KARTU_DISAMARKAN]");
}
