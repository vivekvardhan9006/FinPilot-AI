"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CheckCircle2, Plus, Target, Trash2, Pencil, History } from "lucide-react";
import { contributionSchema, goalSchema, type ContributionValues, type GoalValues } from "@/lib/validations";
import type { GoalContribution, SavingsGoal } from "@/types";
import { useData } from "@/lib/demo-services/data-store";
import { goalProgress } from "@/lib/calculations/finance";
import { formatCurrency, formatDate, todayISO } from "@/lib/formatters";
import { Card, DemoBadge, EmptyState, PageHeader, ProgressBar, StatCard } from "@/components/shared/primitives";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export default function GoalsPage() {
  const { goals, contributions, addGoal, updateGoal, deleteGoal, addContribution, deleteContribution } = useData();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [deleting, setDeleting] = useState<SavingsGoal | null>(null);
  const [contribTarget, setContribTarget] = useState<SavingsGoal | null>(null);
  const [historyGoal, setHistoryGoal] = useState<SavingsGoal | null>(null);
  const [deletingContribution, setDeletingContribution] = useState<GoalContribution | null>(null);

  const totalTarget = goals.reduce((a, g) => a + g.targetAmount, 0);
  const totalSaved = goals.reduce((a, g) => a + g.savedAmount, 0);
  const completed = goals.filter((g) => goalProgress(g).complete).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Savings Goals"
        description="Set targets and track contributions. Every contribution updates progress everywhere."
        badge={<DemoBadge label="Live account data" />}
        actions={
          <Button
            className="bg-sky-500 text-slate-950 hover:bg-sky-400"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden /> Create goal
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Targets" value={formatCurrency(totalTarget)} icon={<Target className="h-5 w-5" />} />
        <StatCard label="Total Saved" value={formatCurrency(totalSaved)} icon={<span aria-hidden>₹</span>} tone="success" />
        <StatCard
          label="Completed Goals"
          value={`${completed} of ${goals.length}`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone={completed > 0 ? "success" : "default"}
        />
      </div>

      {goals.length === 0 ? (
        <EmptyState
          icon={<Target className="h-6 w-6" />}
          title="No savings goals yet"
          description="Create a goal like an Emergency Fund or a New Laptop to start tracking progress."
          action={
            <Button className="bg-sky-500 text-slate-950 hover:bg-sky-400" onClick={() => setFormOpen(true)}>
              <Plus className="mr-2 h-4 w-4" aria-hidden /> Create goal
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {goals.map((g) => {
            const p = goalProgress(g);
            return (
              <Card key={g.id} className="flex flex-col justify-between transition-colors hover:border-slate-700">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-slate-100">{g.title}</p>
                      {g.note ? <p className="mt-0.5 text-xs text-slate-500">{g.note}</p> : null}
                    </div>
                    {p.complete && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-800/60 bg-emerald-950/40 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" aria-hidden /> Reached
                      </span>
                    )}
                  </div>

                  <div className="mt-4 space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Target</span>
                      <span className="tabular-nums text-slate-200">{formatCurrency(g.targetAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Saved</span>
                      <span className="tabular-nums text-emerald-400">{formatCurrency(g.savedAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Remaining</span>
                      <span className="tabular-nums text-slate-200">{formatCurrency(p.remaining)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Target date</span>
                      <span className="text-slate-200">{formatDate(g.targetDate)}</span>
                    </div>
                  </div>

                  <div className="mt-3">
                    <ProgressBar value={p.percent} tone={p.complete ? "success" : "primary"} />
                    <p className="mt-1 text-right text-[11px] text-slate-500">{Math.round(p.percent)}% complete</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    className="flex-1 bg-sky-500 text-slate-950 hover:bg-sky-400"
                    disabled={p.complete}
                    onClick={() => setContribTarget(g)}
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" aria-hidden /> Contribute
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setHistoryGoal(g)} aria-label={`View ${g.title} history`}>
                    <History className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditing(g);
                      setFormOpen(true);
                    }}
                    aria-label={`Edit ${g.title}`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-red-400 hover:text-red-300"
                    onClick={() => setDeleting(g)}
                    aria-label={`Delete ${g.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <GoalFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        onSave={async (values) => {
          const error = editing ? await updateGoal(editing.id, values) : await addGoal({ ...values, note: values.note ?? null, savedAmount: 0 });
          if (error) {
            toast.error(error);
            return error;
          }
          toast.success(editing ? "Goal updated." : "Goal created. Add contributions to start tracking progress.");
          return null;
        }}
      />

      <ContributionDialog
        goal={contribTarget}
        onClose={() => setContribTarget(null)}
        onSubmit={async (values) => {
          if (!contribTarget) return "No goal selected.";
          const error = await addContribution({ ...values, goalId: contribTarget.id, note: values.note ?? null });
          if (error) {
            toast.error(error);
            return error;
          }
          toast.success(`Contribution of ${formatCurrency(values.amount)} added to "${contribTarget.title}".`);
          return null;
        }}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete "${deleting?.title ?? ""}"?`}
        description="This permanently removes the goal and its contribution history."
        confirmLabel="Delete goal"
        onConfirm={async () => {
          if (!deleting) return;
          const error = await deleteGoal(deleting.id);
          if (error) toast.error(error);
          else toast.success("Goal deleted.");
          setDeleting(null);
        }}
      />

      <Dialog open={!!historyGoal} onOpenChange={(o) => !o && setHistoryGoal(null)}>
        <DialogContent className="border-slate-800 bg-slate-900 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{historyGoal?.title} — contribution history</DialogTitle>
            <DialogDescription>Contributions update the saved amount and progress automatically.</DialogDescription>
          </DialogHeader>
          {historyGoal && (
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {contributions.filter((c) => c.goalId === historyGoal.id).length === 0 ? (
                <EmptyState title="No contributions yet" description="Add a contribution to start tracking." />
              ) : (
                [...contributions]
                  .filter((c) => c.goalId === historyGoal.id)
                  .sort((a, b) => (a.date < b.date ? 1 : -1))
                  .map((c) => (
                    <div key={c.id} className="flex items-center justify-between rounded-lg border border-slate-800 p-3 text-sm">
                      <div>
                        <p className="font-medium text-slate-200">{formatCurrency(c.amount)}</p>
                        <p className="text-xs text-slate-500">
                          {formatDate(c.date)}
                          {c.note ? ` · ${c.note}` : ""}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-red-400 hover:text-red-300"
                        onClick={() => setDeletingContribution(c)}
                        aria-label={`Delete contribution of ${formatCurrency(c.amount)}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      </Button>
                    </div>
                  ))
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deletingContribution}
        onOpenChange={(o) => !o && setDeletingContribution(null)}
        title="Delete this contribution?"
        description={`The saved amount of "${historyGoal?.title ?? ""}" will be recalculated.`}
        confirmLabel="Delete contribution"
        onConfirm={async () => {
          if (!deletingContribution) return;
          const error = await deleteContribution(deletingContribution.id);
          if (error) toast.error(error);
          else toast.success("Contribution removed and goal progress recalculated.");
          setDeletingContribution(null);
        }}
      />
    </div>
  );
}

function GoalFormDialog({
  open,
  onOpenChange,
  editing,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: SavingsGoal | null;
  onSave: (values: { title: string; targetAmount: number; targetDate: string; note?: string }) => Promise<string | null>;
}) {
  const form = useForm<GoalValues>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      title: editing?.title ?? "",
      targetAmount: editing?.targetAmount ?? ("" as unknown as number),
      targetDate: editing?.targetDate ?? "",
      note: editing?.note ?? "",
    },
  });

  React.useEffect(() => {
    if (open) {
      form.reset({
        title: editing?.title ?? "",
        targetAmount: editing?.targetAmount ?? ("" as unknown as number),
        targetDate: editing?.targetDate ?? "",
        note: editing?.note ?? "",
      });
    }
  }, [open, editing, form]);

  const submit = form.handleSubmit(async (values) => {
    const error = await onSave({
      title: values.title.trim(),
      targetAmount: Math.round(values.targetAmount * 100) / 100,
      targetDate: values.targetDate,
      note: values.note?.trim() || undefined,
    });
    if (!error) onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-slate-800 bg-slate-900 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit goal" : "Create goal"}</DialogTitle>
          <DialogDescription>Define a savings target and a date to reach it.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit} noValidate>
          <div className="space-y-2">
            <Label htmlFor="goal-title">Goal title</Label>
            <Input id="goal-title" placeholder="e.g. Emergency Fund" {...form.register("title")} />
            {form.formState.errors.title && (
              <p className="text-xs text-red-400">{form.formState.errors.title.message}</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="goal-target">Target amount (₹)</Label>
              <Input
                id="goal-target"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                {...form.register("targetAmount", { valueAsNumber: true })}
              />
              {form.formState.errors.targetAmount && (
                <p className="text-xs text-red-400">{form.formState.errors.targetAmount.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="goal-date">Target date</Label>
              <Input id="goal-date" type="date" min={todayISO()} {...form.register("targetDate")} />
              {form.formState.errors.targetDate && (
                <p className="text-xs text-red-400">{form.formState.errors.targetDate.message}</p>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="goal-note">Note (optional)</Label>
            <Textarea id="goal-note" rows={2} placeholder="Why does this goal matter?" {...form.register("note")} />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-sky-500 text-slate-950 hover:bg-sky-400">
              {editing ? "Save changes" : "Create goal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ContributionDialog({
  goal,
  onClose,
  onSubmit,
}: {
  goal: SavingsGoal | null;
  onClose: () => void;
  onSubmit: (values: { amount: number; date: string; note?: string }) => Promise<string | null>;
}) {
  const form = useForm<ContributionValues>({
    resolver: zodResolver(contributionSchema),
    defaultValues: { amount: "" as unknown as number, date: todayISO(), note: "" },
  });

  React.useEffect(() => {
    if (goal) form.reset({ amount: "" as unknown as number, date: todayISO(), note: "" });
  }, [goal, form]);

  const submit = form.handleSubmit(async (values) => {
    const error = await onSubmit({
      amount: Math.round(values.amount * 100) / 100,
      date: values.date,
      note: values.note?.trim() || undefined,
    });
    if (!error) onClose();
  });

  return (
    <Dialog open={!!goal} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="border-slate-800 bg-slate-900 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add contribution — {goal?.title}</DialogTitle>
          <DialogDescription>
            {goal
              ? `Currently saved: ${formatCurrency(goal.savedAmount)} of ${formatCurrency(goal.targetAmount)}.`
              : ""}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit} noValidate>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="contrib-amount">Amount (₹)</Label>
              <Input
                id="contrib-amount"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                {...form.register("amount", { valueAsNumber: true })}
              />
              {form.formState.errors.amount && (
                <p className="text-xs text-red-400">{form.formState.errors.amount.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="contrib-date">Date</Label>
              <Input id="contrib-date" type="date" {...form.register("date")} />
              {form.formState.errors.date && (
                <p className="text-xs text-red-400">{form.formState.errors.date.message}</p>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="contrib-note">Note (optional)</Label>
            <Input id="contrib-note" placeholder="e.g. Monthly top-up" {...form.register("note")} />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="bg-sky-500 text-slate-950 hover:bg-sky-400">
              Add contribution
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
