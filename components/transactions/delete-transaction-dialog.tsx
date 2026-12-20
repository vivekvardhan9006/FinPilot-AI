"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Trash2, Loader2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { formatCurrency } from "@/lib/formatters";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function DeleteTransactionDialog({
  txn,
  onClose,
}: {
  txn: { id: string; title: string; amount: number } | null;
  onClose: () => void;
}) {
  const { deleteTransaction } = useStore();
  const [busy, setBusy] = useState(false);

  return (
    <AlertDialog open={!!txn} onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent className="border-slate-800 bg-slate-900">
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this transaction?</AlertDialogTitle>
          <AlertDialogDescription>
            {txn
              ? `"${txn.title}" (${formatCurrency(txn.amount)}) will be permanently removed from your records. Budgets, analytics, and dashboard summaries will update immediately.`
              : ""}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onClose}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="bg-red-600 text-white hover:bg-red-500"
            disabled={busy}
            onClick={async (e) => {
              e.preventDefault();
              if (!txn) return;
              setBusy(true);
              const error = await deleteTransaction(txn.id);
              setBusy(false);
              if (error) {
                toast.error(error);
                return;
              }
              toast.success("Transaction deleted.");
              onClose();
            }}
          >
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <Trash2 className="mr-2 h-4 w-4" aria-hidden />}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
