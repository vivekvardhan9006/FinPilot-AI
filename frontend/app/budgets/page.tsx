"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AlertTriangle, Pencil, Plus, Trash2 } from "lucide-react";
import { budgetSchema, type BudgetValues } from "@/lib/validations";
import { EXPENSE_CATEGORIES, type Budget, type BudgetStatus } from "@/types";
import type { BudgetWithSpend } from "@/lib/calculations/finance";
import { useData } from "@/lib/demo-services/data-store";
import { formatCurrency } from "@/lib/formatters";
import { Card, DemoBadge, EmptyState, PageHeader, ProgressBar, StatCard } from "@/components/shared/primitives";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { cn } from "@/lib/utils";

const CATEGORY_ICONS: Record<string, string> = {
  Food: "🍽️",
  Shopping: "🛍️",
  Transportation: "🚗",
  Housing: "🏠",
  Entertainment: "🎬",
  Healthcare: "🏥",
  Education: "🎓",
  Utilities: "💡",
  Others: "📦",
};

const STATUS_META: Record<BudgetStatus, { label: string; className: string }> = {
  normal: { label: "Normal", className: "border-emerald-800/60 bg-emerald-950/40 text-emerald-300" },
  approaching: { label: "Approaching limit", className: "border-amber-800/60 bg-amber-950/40 text-amber-300" },
  exceeded: { label: "Exceeded", className: "border-red-800/60 bg-red-950/40 text-red-300" },
};

export default function BudgetsPage() {
  const { budgetsWithSpend, addBudget, updateBudget, deleteBudget, transactions } = useData();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [deleting, setDeleting] = useState<Budget | null>(null);
  const [details, setDetails] = useState<BudgetWithSpend | null>(null);

  const totalLimit = budgetsWithSpend.reduce((a, b) => a + b.limit, 0);
  const totalSpent = budgetsWithSpend.reduce((a, b) => a + b.spent, 0);
  const remaining = Math.max(0, totalLimit - totalSpent);
  const utilization = totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Budget Management"
        description="Monthly spending limits per category. Budgets update automatically as transactions change."
        badge={<DemoBadge label="Live account data" />}
        actions={
          <Button
            className="bg-sky-500 text-slate-950 hover:bg-sky-400"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden /> Create budget
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Budget" value={formatCurrency(totalLimit)} icon={<span aria-hidden>Σ</span>} />
        <StatCard label="Total Spent" value={formatCurrency(totalSpent)} icon={<span aria-hidden>↓</span>} tone={totalSpent > totalLimit ? "danger" : "default"} />
        <StatCard label="Remaining" value={formatCurrency(remaining)} icon={<span aria-hidden>✓</span>} tone={remaining > 0 ? "success" : "danger"} />
        <StatCard
          label="Overall Utilization"
          value={`${Math.round(utilization)}%`}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone={utilization >= 100 ? "danger" : utilization >= 80 ? "warning" : "success"}
        />
      </div>

      {budgetsWithSpend.length === 0 ? (
        <EmptyState
          title="No budgets yet"
          description="Create your first category budget to start tracking spending limits."
          action={
            <Button className="bg-sky-500 text-slate-950 hover:bg-sky-400" onClick={() => setFormOpen(true)}>
              <Plus className="mr-2 h-4 w-4" aria-hidden /> Create budget
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {budgetsWithSpend.map((b) => (
            <Card key={b.id} className="flex flex-col justify-between transition-colors hover:border-slate-700">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800 text-lg" aria-hidden>
                      {CATEGORY_ICONS[b.category] ?? "📦"}
                    </span>
                    <div>
                      <p className="font-medium text-slate-100">{b.category}</p>
                      <p className="text-xs capitalize text-slate-500">{b.period} budget</p>
                    </div>
                  </div>
                  <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-medium", STATUS_META[b.status].className)}>
                    {STATUS_META[b.status].label}
                  </span>
                </div>

                <div className="mt-4 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Limit</span>
                    <span className="tabular-nums text-slate-200">{formatCurrency(b.limit)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Spent</span>
                    <span className="tabular-nums text-slate-200">{formatCurrency(b.spent)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Remaining</span>
                    <span className={cn("tabular-nums font-medium", b.remaining < 0 ? "text-red-400" : "text-emerald-400")}>
                      {formatCurrency(b.remaining)}
                    </span>
                  </div>
                </div>

                <div className="mt-3">
                  <ProgressBar value={b.utilization} />
                  <p className="mt-1 text-right text-[11px] text-slate-500">{Math.round(b.utilization)}% used</p>
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => setDetails(b)}>
                  Details
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditing({ id: b.id, category: b.category as Budget["category"], limit: b.limit, period: b.period ?? "monthly", startDate: b.startDate, endDate: b.endDate });
                    setFormOpen(true);
                  }}
                  aria-label={`Edit ${b.category} budget`}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-red-400 hover:text-red-300"
                  onClick={() =>
  setDeleting({
    ...b,
    period: b.period ?? "monthly",
  })
}
                  aria-label={`Delete ${b.category} budget`}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <BudgetFormDialog open={formOpen} onOpenChange={setFormOpen} editing={editing} />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.category ?? ""} budget?`}
        description="This removes the budget only. Your transactions are kept."
        confirmLabel="Delete budget"
        onConfirm={async () => {
          if (!deleting) return;
          const error = await deleteBudget(deleting.id);
          if (error) toast.error(error);
          else toast.success("Budget deleted.");
          setDeleting(null);
        }}
      />

      <Dialog open={!!details} onOpenChange={(o) => !o && setDetails(null)}>
        <DialogContent className="border-slate-800 bg-slate-900 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{details?.category} budget</DialogTitle>
            <DialogDescription>
              Spending against this budget is calculated from expense transactions in the budget period.
            </DialogDescription>
          </DialogHeader>
          {details && (
            <dl className="space-y-2 text-sm">
              {[
                ["Budget limit", formatCurrency(details.limit)],
                ["Spent so far", formatCurrency(details.spent)],
                ["Remaining", formatCurrency(details.remaining)],
                ["Utilization", `${Math.round(details.utilization)}%`],
                ["Period", `${details.startDate} → ${details.endDate}`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="text-right font-medium text-slate-200">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BudgetFormDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Budget | null;
}) {
  const { addBudget, updateBudget } = useData();
  const [category, setCategory] = useState<string>(editing?.category ?? "");
  const [period, setPeriod] = useState<string>(editing?.period ?? "monthly");

  const form = useForm<BudgetValues>({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      category: (editing?.category as BudgetValues["category"] | undefined) ?? undefined,
      limit: editing?.limit ?? ("" as unknown as number),
      period: editing?.period ?? "monthly",
      startDate: editing?.startDate ?? new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
      endDate: editing?.endDate ?? new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().slice(0, 10),
    },
  });

  React.useEffect(() => {
    if (open) {
      form.reset({
        category: editing?.category as BudgetValues["category"] | undefined,
        limit: editing?.limit ?? ("" as unknown as number),
        period: editing?.period ?? "monthly",
        startDate: editing?.startDate ?? new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
        endDate: editing?.endDate ?? new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().slice(0, 10),
      });
      setCategory(editing?.category ?? "");
      setPeriod(editing?.period ?? "monthly");
    }
  }, [open, editing, form]);

  const submit = form.handleSubmit(async (values) => {
    const error = editing
      ? await updateBudget(editing.id, { ...values, category: values.category, period: values.period as Budget["period"] })
      : await addBudget({ ...values, period: values.period as Budget["period"] });
    if (error) {
      toast.error(error);
      return;
    }
    toast.success(editing ? "Budget updated." : "Budget created. Spending is tracked automatically.");
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-slate-800 bg-slate-900 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit budget" : "Create budget"}</DialogTitle>
          <DialogDescription>Set a spending limit for one expense category.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit} noValidate>
          <div className="space-y-2">
            <Label>Category</Label>
            <Select
              value={category}
              onValueChange={(v) => {
                setCategory(v);
                form.setValue("category", v as BudgetValues["category"]);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {EXPENSE_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.category && (
              <p className="text-xs text-red-400">{form.formState.errors.category.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="budget-limit">Budget amount (₹)</Label>
            <Input
              id="budget-limit"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              {...form.register("limit", { valueAsNumber: true })}
            />
            {form.formState.errors.limit && (
              <p className="text-xs text-red-400">{form.formState.errors.limit.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Period</Label>
            <Select
              value={period}
              onValueChange={(v) => {
                setPeriod(v);
                form.setValue("period", v as BudgetValues["period"]);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="custom">Custom dates</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="budget-start">Start date</Label>
              <Input id="budget-start" type="date" {...form.register("startDate")} />
              {form.formState.errors.startDate && (
                <p className="text-xs text-red-400">{form.formState.errors.startDate.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="budget-end">End date</Label>
              <Input id="budget-end" type="date" {...form.register("endDate")} />
              {form.formState.errors.endDate && (
                <p className="text-xs text-red-400">{form.formState.errors.endDate.message}</p>
              )}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-sky-500 text-slate-950 hover:bg-sky-400">
              {editing ? "Save changes" : "Create budget"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
