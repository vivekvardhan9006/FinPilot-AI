"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowDownRight, ArrowUpRight, Download, Pencil, Plus, Search, Trash2, Wallet, X } from "lucide-react";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, type Transaction } from "@/types";
import { useStore } from "@/lib/store";
import { totalExpenses, totalIncome, netCashFlow } from "@/lib/calculations/finance";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { Card, EmptyState, PageHeader, StatCard } from "@/components/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TransactionFormDialog } from "@/components/transactions/transaction-form-dialog";
import { DeleteTransactionDialog } from "@/components/transactions/delete-transaction-dialog";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

type SortKey = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";

export default function TransactionsPage() {
  const searchParams = useSearchParams();
  const { transactions, loading } = useStore();

  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [category, setCategory] = useState<string>("all");
  const [type, setType] = useState<string>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<SortKey>("date-desc");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const [viewing, setViewing] = useState<Transaction | null>(null);

  const toUiTxn = React.useCallback((t: (typeof transactions)[number]): Transaction => ({
    id: t.id,
    title: t.title,
    amount: t.amount,
    type: t.type,
    category: t.category,
    date: t.date,
    paymentMethod: t.paymentMethod ?? "—",
    notes: t.notes,
  }), []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((t) => {
        if (q && !(`${t.title} ${t.notes ?? ""}`.toLowerCase().includes(q))) return false;
        if (category !== "all" && t.category !== category) return false;
        if (type !== "all" && t.type !== type) return false;
        if (from && t.date < from) return false;
        if (to && t.date > to) return false;
        return true;
      })
      .map(toUiTxn);
  }, [transactions, search, category, type, from, to, toUiTxn]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      switch (sort) {
        case "date-asc":
          return a.date < b.date ? -1 : 1;
        case "amount-desc":
          return b.amount - a.amount;
        case "amount-asc":
          return a.amount - b.amount;
        default:
          return a.date < b.date ? 1 : -1;
      }
    });
    return copy;
  }, [filtered, sort]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageRows = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const income = totalIncome(transactions);
  const expenses = totalExpenses(transactions);
  const net = netCashFlow(transactions);

  const clearFilters = () => {
    setSearch("");
    setCategory("all");
    setType("all");
    setFrom("");
    setTo("");
    setSort("date-desc");
    setPage(1);
  };

  const hasFilters = search || category !== "all" || type !== "all" || from || to;

  const exportCsv = () => {
    if (sorted.length === 0) {
      toast.error("Nothing to export with the current filters.");
      return;
    }
    const esc = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
    const header = ["Title", "Amount", "Type", "Category", "Date", "Payment Method", "Notes"].join(",");
    const rows = sorted.map((t) =>
      [esc(t.title), t.amount, t.type, t.category, t.date, t.paymentMethod, esc(t.notes ?? "")].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `finpilot-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${sorted.length} transactions to CSV.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        description="Every record here is stored in your account and drives your dashboard, budgets, and analytics."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportCsv}>
              <Download className="mr-2 h-4 w-4" aria-hidden /> Export CSV
            </Button>
            <Button
              className="bg-sky-500 text-slate-950 hover:bg-sky-400"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="mr-2 h-4 w-4" aria-hidden /> Add transaction
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Income" value={formatCurrency(income)} icon={<ArrowUpRight className="h-5 w-5" />} tone="success" />
        <StatCard label="Total Expenses" value={formatCurrency(expenses)} icon={<ArrowDownRight className="h-5 w-5" />} tone="danger" />
        <StatCard
          label="Net Cash Flow"
          value={formatCurrency(net, { sign: net > 0 })}
          icon={<Wallet className="h-5 w-5" />}
          tone={net >= 0 ? "success" : "danger"}
        />
      </div>

      <Card>
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by title or notes…"
              className="pl-9"
              aria-label="Search transactions"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <Select value={category} onValueChange={(v) => { setCategory(v); setPage(1); }}>
              <SelectTrigger aria-label="Filter by category">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {[...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={type} onValueChange={(v) => { setType(v); setPage(1); }}>
              <SelectTrigger aria-label="Filter by type">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="expense">Expense</SelectItem>
              </SelectContent>
            </Select>
            <Input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} aria-label="From date" />
            <Input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} aria-label="To date" />
            <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
              <SelectTrigger aria-label="Sort order">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date-desc">Newest first</SelectItem>
                <SelectItem value="date-asc">Oldest first</SelectItem>
                <SelectItem value="amount-desc">Amount: high to low</SelectItem>
                <SelectItem value="amount-asc">Amount: low to high</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {hasFilters && (
            <div>
              <Button variant="ghost" size="sm" onClick={clearFilters} className="text-slate-400">
                <X className="mr-1 h-3.5 w-3.5" aria-hidden /> Clear filters
              </Button>
            </div>
          )}
        </div>
      </Card>

      <Card padded={false}>
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500" role="status">Loading transactions…</div>
        ) : pageRows.length === 0 ? (
          <EmptyState
            className="m-5"
            title="You haven't added any transactions yet"
            description={hasFilters ? "Try adjusting or clearing your filters." : "Add your first transaction, or import a CSV statement."}
            action={
              <Button
                className="bg-sky-500 text-slate-950 hover:bg-sky-400"
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="mr-2 h-4 w-4" aria-hidden /> Add transaction
              </Button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-800 hover:bg-transparent">
                    <TableHead>Description</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="hidden md:table-cell">Method</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageRows.map((t) => (
                    <TableRow key={t.id} className="border-slate-800">
                      <TableCell className="max-w-[220px]">
                        <button className="truncate text-left font-medium text-slate-200 hover:text-sky-300" onClick={() => setViewing(t)} aria-label={`View details of ${t.title}`}>
                          {t.title}
                        </button>
                      </TableCell>
                      <TableCell className={cn("font-medium tabular-nums", t.type === "income" ? "text-emerald-400" : "text-slate-200")}>
                        {t.type === "income" ? "+" : "-"}
                        {formatCurrency(t.amount)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="border-slate-700 text-slate-300">
                          {t.category}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className={cn("text-xs font-medium capitalize", t.type === "income" ? "text-emerald-400" : "text-slate-400")}>
                          {t.type}
                        </span>
                      </TableCell>
                      <TableCell className="text-slate-400">{formatDate(t.date)}</TableCell>
                      <TableCell className="hidden text-slate-400 md:table-cell">{t.paymentMethod}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditing(t); setFormOpen(true); }} aria-label={`Edit ${t.title}`}>
                            <Pencil className="h-3.5 w-3.5" aria-hidden />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-red-400 hover:text-red-300" onClick={() => setDeleting(t)} aria-label={`Delete ${t.title}`}>
                            <Trash2 className="h-3.5 w-3.5" aria-hidden />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-800 px-5 py-3 sm:flex-row">
              <p className="text-xs text-slate-500">
                Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, sorted.length)} of {sorted.length}
              </p>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>
                  Previous
                </Button>
                <span className="text-xs text-slate-400">Page {safePage} of {pageCount}</span>
                <Button variant="outline" size="sm" disabled={safePage >= pageCount} onClick={() => setPage(safePage + 1)}>
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {formOpen && <TransactionFormDialog open={formOpen} onOpenChange={(open) => { setFormOpen(open); if (!open) setEditing(null); }} editing={editing} />}
      <DeleteTransactionDialog txn={deleting} onClose={() => setDeleting(null)} />

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="border-slate-800 bg-slate-900 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Transaction details</DialogTitle>
            <DialogDescription>Saved record from your account.</DialogDescription>
          </DialogHeader>
          {viewing && (
            <dl className="space-y-2 text-sm">
              {[
                ["Title", viewing.title],
                ["Amount", formatCurrency(viewing.amount)],
                ["Type", viewing.type],
                ["Category", viewing.category],
                ["Date", formatDate(viewing.date)],
                ["Payment method", viewing.paymentMethod],
                ["Notes", viewing.notes || "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="text-right font-medium capitalize text-slate-200">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
