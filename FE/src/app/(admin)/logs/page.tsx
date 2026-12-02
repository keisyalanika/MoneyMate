"use client";

import { useState } from "react";
import { Check, Download, RotateCcw } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/tables/DataTable";
import { useLogs, useUndoLog } from "@/hooks/queries/useLogs";
import { useTableStore } from "@/stores/tableStore";
import type { AuditLog } from "@/types";

const actions = [
  "ACTIVATE_USER",
  "DEACTIVATE_USER",
  "DELETE_USER",
  "CREATE_USER",
  "CREATE_CATEGORY",
  "UPDATE_CATEGORY",
  "DELETE_CATEGORY",
  "SEND_NOTIFICATION",
  "DELETE_NOTIFICATION",
  "UNDO_DELETE_USER",
  "UNDO_ACTIVATE_USER",
  "UNDO_DEACTIVATE_USER",
  "UNDO_CREATE_USER",
  "UNDO_CREATE_CATEGORY",
  "UNDO_UPDATE_CATEGORY",
  "UNDO_DELETE_CATEGORY",
  "UNDO_SEND_NOTIFICATION",
  "UNDO_DELETE_NOTIFICATION",
  "UPDATE_SETTINGS",
  "LOGIN",
];

const columns: ColumnDef<AuditLog>[] = [
  {
    id: "time",
    accessorFn: (row) => row.timeRaw,
    header: "Waktu",
    cell: ({ row }) => <span className="text-subtle">{row.original.time}</span>,
  },
  {
    accessorKey: "admin",
    header: "Admin",
    cell: ({ getValue }) => (
      <span className="font-semibold text-ink">{getValue<string>()}</span>
    ),
  },
  {
    accessorKey: "action",
    header: "Aksi",
    cell: ({ getValue }) => (
      <span className="rounded-md bg-field px-2 py-1 text-[9px] font-bold tracking-wide text-brand">
        {getValue<string>()}
      </span>
    ),
  },
  {
    accessorKey: "target",
    header: "Target",
    cell: ({ getValue }) => <span className="text-ink">{getValue<string>()}</span>,
  },
  {
    accessorKey: "description",
    header: "Deskripsi",
    enableSorting: false,
    cell: ({ getValue }) => <span className="text-subtle">{getValue<string>()}</span>,
  },
  {
    id: "undo",
    header: "Undo",
    enableSorting: false,
    cell: ({ row, table }) => {
      const meta = table.options.meta as
        | { onUndo?: (log: AuditLog) => void }
        | undefined;
      const log = row.original;

      if (log.undoneAt) {
        return (
          <span
            title={`Sudah di-undo pada ${log.undoneAt}`}
            className="inline-flex items-center gap-1 rounded-md bg-okbg px-2 py-1 text-[10px] font-semibold text-ok"
          >
            <Check className="size-3" />
            Sudah di-undo
          </span>
        );
      }

      if (log.canUndo) {
        return (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 gap-1 rounded-lg border-line bg-surface px-2.5 text-[11px] font-semibold text-brand hover:bg-tint"
            onPress={() => meta?.onUndo?.(log)}
          >
            <RotateCcw className="size-3" />
            Undo
          </Button>
        );
      }

      return <span className="text-subtle">-</span>;
    },
  },
];

export default function LogsPage() {
  const search = useTableStore((state) => state.tables.logs?.search ?? "");
  const action = useTableStore((state) => state.tables.logs?.filters.action ?? "all");
  const setFilter = useTableStore((state) => state.setFilter);

  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const { data = [], isLoading } = useLogs({ search, action });
  const undoLog = useUndoLog();

  const exportCsv = () => {
    const header = ["Waktu", "Admin", "Aksi", "Target", "Deskripsi", "Status Undo"];
    const rows = data.map((log) => [
      log.time,
      log.admin,
      log.action,
      log.target,
      log.description,
      log.undoneAt ? `Di-undo (${log.undoneAt})` : log.canUndo ? "Bisa di-undo" : "-",
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmUndo = async () => {
    if (!selectedLog) return;
    await undoLog.mutateAsync(selectedLog.id);
    setSelectedLog(null);
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Audit Logs"
        subtitle="Riwayat aktivitas administrator di portal"
        action={
          <Button
            type="button"
            onClick={exportCsv}
            variant="outline"
            className="h-10 gap-1.5 rounded-[10px] border-line bg-surface px-3.5 text-xs font-semibold text-brand"
          >
            <Download className="size-3.5" />
            Export CSV
          </Button>
        }
      />

      <Card className="gap-0 rounded-2xl py-0 ring-1 ring-line">
        <div className="p-4">
          <DataTable<AuditLog>
            id="logs"
            columns={columns}
            data={data}
            isLoading={isLoading}
            searchPlaceholder="Cari deskripsi aktivitas..."
            emptyMessage="Tidak ada aktivitas yang cocok."
            meta={{
              onUndo: (log: AuditLog) => setSelectedLog(log),
            }}
            toolbar={
              <Select
                selectedKey={action}
                onSelectionChange={(key) => setFilter("logs", "action", String(key))}
                aria-label="Filter aksi log"
                className="w-[190px]"
              >
                <SelectTrigger className="h-10 rounded-[10px] border-line bg-surface px-3 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem id="all">Semua aksi</SelectItem>
                  {actions.map((item) => (
                    <SelectItem key={item} id={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />
        </div>
      </Card>

      <Dialog
        isOpen={selectedLog !== null}
        onOpenChange={(open) => {
          if (!open && !undoLog.isPending) setSelectedLog(null);
        }}
        className="rounded-2xl p-0 sm:max-w-md"
      >
        <div className="flex flex-col gap-4 p-5">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold text-ink">
              Batalkan aktivitas ini?
            </DialogTitle>
          </DialogHeader>

          {selectedLog && (
            <div className="flex flex-col gap-2.5 text-xs text-subtle">
              <div className="rounded-xl border border-line bg-field p-3">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="rounded-md bg-surface px-2 py-0.5 text-[10px] font-bold text-brand ring-1 ring-line">
                    {selectedLog.action}
                  </span>
                  <span className="text-[11px] font-medium text-ink">
                    {selectedLog.target}
                  </span>
                </div>
                <p className="text-xs text-ink">{selectedLog.description}</p>
              </div>
              <p className="leading-relaxed">
                Tindakan ini akan mengembalikan data ke kondisi sebelum aktivitas dilakukan.
              </p>
            </div>
          )}

          <DialogFooter className="mx-0 mb-0 gap-2 border-0 bg-transparent p-0">
            <Button
              variant="ghost"
              type="button"
              className="h-10 rounded-[10px] text-xs text-subtle"
              isDisabled={undoLog.isPending}
              onPress={() => setSelectedLog(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              isDisabled={undoLog.isPending}
              onPress={handleConfirmUndo}
              className="h-10 gap-1.5 rounded-[10px] bg-brand px-4 text-xs font-bold text-[#FFF7F2] hover:bg-brand/90"
            >
              <RotateCcw className="size-3.5" />
              {undoLog.isPending ? "Memproses..." : "Ya, Undo"}
            </Button>
          </DialogFooter>
        </div>
      </Dialog>
    </div>
  );
}
