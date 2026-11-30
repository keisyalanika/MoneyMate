"use client";

import { useEffect } from "react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[MoneyMate] Route error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
      <h2 className="text-lg font-extrabold text-ink">Terjadi kesalahan</h2>
      <p className="max-w-md text-xs text-subtle">
        Halaman gagal dimuat. Silakan coba lagi. Jika masalah berlanjut, pastikan
        backend aktif lalu muat ulang.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-1 rounded-[10px] bg-brand px-4 py-2 text-xs font-semibold text-[#FFF7F2] transition-opacity hover:opacity-90"
      >
        Coba lagi
      </button>
    </div>
  );
}
