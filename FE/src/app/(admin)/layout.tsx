import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AdminShell } from "@/components/layout/AdminShell";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const store = await cookies();
  const token = store.get("mm_token")?.value;
  if (!token) {
    redirect("/login");
  }

  // Verifikasi role di server agar token non-admin tidak bisa membuka panel.
  const apiBase = process.env.API_BASE_URL ?? "http://localhost:5000/api";
  let role: string | null = null;
  try {
    const response = await fetch(`${apiBase}/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (response.ok) {
      const body = await response.json();
      const user = body?.data ?? body;
      role = typeof user?.role === "string" ? user.role : null;
    } else if (response.status === 401 || response.status === 403) {
      role = "unauthorized";
    }
  } catch {
    // Backend tidak terjangkau: biarkan halaman tampil, error ditangani klien.
  }

  if (role === "unauthorized" || (role !== null && role !== "admin")) {
    redirect("/login");
  }

  return <AdminShell>{children}</AdminShell>;
}
