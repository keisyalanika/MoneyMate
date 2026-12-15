"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { logService } from "@/lib/services/logs";
import { dashboardService } from "@/lib/services/dashboard";
import { useToastStore } from "@/stores/toastStore";

export function useLogs(query: { search?: string; action?: string }) {
  return useQuery({
    queryKey: ["logs", "list", query],
    queryFn: () => logService.list(query),
    placeholderData: (previous) => previous,
    refetchInterval: 20_000,
  });
}

export function useUndoLog() {
  const queryClient = useQueryClient();
  const toast = useToastStore((state) => state.push);

  return useMutation({
    mutationFn: (id: number) => logService.undo(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["logs"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast(res?.message || "Aktivitas berhasil di-undo", "success");
    },
    onError: (error: Error) => toast(error.message, "error"),
  });
}

export function useDashboard() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: dashboardService.get,
    refetchInterval: 15_000,
  });
}
