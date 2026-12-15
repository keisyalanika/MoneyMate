"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { categoryService } from "@/lib/services/categories";
import type { AdminCategory, CategoryType } from "@/types";
import { useToastStore } from "@/stores/toastStore";

export const categoryKeys = {
  all: ["categories"] as const,
  list: (type: string) => ["categories", "list", type] as const,
};

export function useCategories(type: string) {
  return useQuery({
    queryKey: categoryKeys.list(type),
    queryFn: () => categoryService.list(type),
    placeholderData: (previous) => previous,
    refetchInterval: 15_000,
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  const toast = useToastStore((state) => state.push);

  return useMutation({
    mutationFn: (input: { name: string; type: CategoryType; icon?: string }) =>
      categoryService.create(input),
    onSuccess: (category) => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.all });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast(`Kategori ${category.name} ditambahkan`, "success");
    },
    onError: (error: Error) => toast(error.message, "error"),
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  const toast = useToastStore((state) => state.push);

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: { name: string; type: CategoryType; icon?: string };
    }) => categoryService.update(id, input),
    onSuccess: (category) => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.all });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast(`Kategori ${category.name} diperbarui`, "success");
    },
    onError: (error: Error) => toast(error.message, "error"),
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  const toast = useToastStore((state) => state.push);

  return useMutation({
    mutationFn: categoryService.remove,
    // Hapus langsung dari tampilan (optimistic) supaya tidak terasa delay,
    // lalu rollback bila server menolak.
    onMutate: async (id: number) => {
      await queryClient.cancelQueries({ queryKey: categoryKeys.all });
      const previous = queryClient.getQueriesData<AdminCategory[]>({
        queryKey: categoryKeys.all,
      });
      queryClient.setQueriesData<AdminCategory[]>(
        { queryKey: categoryKeys.all },
        (old) => old?.filter((category) => category.id !== id)
      );
      return { previous };
    },
    onError: (error: Error, _id, context) => {
      context?.previous.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
      toast(error.message, "error");
    },
    onSuccess: () => {
      toast("Kategori dihapus", "success");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.all });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
