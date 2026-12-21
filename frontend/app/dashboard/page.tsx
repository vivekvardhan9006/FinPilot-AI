"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowDownRight,
  ArrowUpRight,
  Info,
  PiggyBank,
  RefreshCw,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useStore } from "@/lib/store";
import {
  categoryTotals,
  goalProgress,
  monthlySeries,
  netCashFlow,
  savingsRate,
  totalExpenses,
  totalIncome,
  withBudgetSpend,
  countObservedDailyExpensePoints,
} from "@/lib/calculations/finance";
import { formatCurrency, formatDate, monthLabel } from "@/lib/formatters";
import { Card, CardTitle, EmptyState, PageHeader, ProgressBar, StatCard } from "@/components/shared/primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TransactionFormDialog } from "@/components/transactions/transaction-form-dialog";
import { DeleteTransactionDialog } from "@/components/transactions/delete-transaction-dialog";
import { cn } from "@/lib/utils";
import type { Transaction } from "@/types";

const PIE_COLORS = ["#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#14b8a6", "#f97316", "#64748b", "#ec4899"];

function TooltipCard({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium text-slate-200">{label}</p>
      {payload.map((p: any, i: number) =>
        p.value === undefined ? null : (
          <p key={i} style={{ color: p.color ?? p.fill }} className="tabular-nums">
            {p.name}: {formatCurrency(p.value)}
          </p>
        )
      )}
    </div>
  );
}

export default function DashboardPage() {
  const {
    user,
    profile,
    transactions,
    budgets,
    goals,
    loading,
    refreshAll,
    updateTransaction,
  } = useStore();
  const [refreshing, setRefreshing] = useState(false);
  const [editTxn, setEditTxn] = useState<null | Transaction>(null);
  const [deleteTxn, setDeleteTxn] = useState<null | Transaction>(null);

  const hasData = transactions.length > 0 || budgets.length > 0 || goals.length > 0;

  const now = useMemo(() => new Date(), []);
  const monthTxns = useMemo(
    () =>
      transactions.filter((t) => {
        const d = new Date(t.date + "T00:00:00");
        return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
      }),
    [transactions, now]
  );

  const prevTxns = useMemo(() => {
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return transactions.filter((t) => {
      const d = new Date(t.date + "T00:00:00");
      return d.getFullYear() === prev.getFullYear() && d.getMonth() === prev.getMonth();
    });
  }, [transactions, now]);

  const income = totalIncome(monthTxns);
  const expenses = totalExpenses(monthTxns);
  const net = netCashFlow(monthTxns);
  const prevIncome = totalIncome(prevTxns);
  const prevExpenses = totalExpenses(prevTxns);
  const rate = savingsRate(income, expenses);

  const budgetsWithSpend = useMemo(() => budgets.map((b) => withBudgetSpend(b, transactions)), [budgets, transactions]);
  const activeBudgets = budgetsWithSpend.filter(
    (b) => b.startDate <= new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10)
  );
  const totalLimit = activeBudgets.reduce((a, b) => a + b.limit, 0);
  const totalSpent = activeBudgets.reduce((a, b) => a + b.spent, 0);
  const utilization = totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0;

  const series = useMemo(() => monthlySeries(transactions, 6), [transactions]);
  const expenseCats = useMemo(() => categoryTotals(monthTxns, "expense"), [monthTxns]);

  const recent = useMemo(
    () => [...transactions].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6),
    [transactions]
  );

  const insights = useMemo(() => {
    const out: { text: string; tone: "info" | "warn" | "good" }[] = [];
    if (expenseCats[0] && prevTxns.length > 0) {
      const prev = categoryTotals(prevTxns, "expense").find((c) => c.category === expenseCats[0].category)?.amount ?? 0;
      if (expenseCats[0].amount > prev) {
        out.push({ text: `Your ${expenseCats[0].category.toLowerCase()} spending is higher than last month.`, tone: "warn" });
      }
    }
    const nearLimit = activeBudgets.find((b) => b.utilization >= 80 && b.utilization < 100);
    if (nearLimit) {
      out.push({ text: `You are close to your ${nearLimit.category} budget (${Math.round(nearLimit.utilization)}% used).`, tone: "warn" });
    }
    if (rate >= 20) {
      out.push({ text: `A ${Math.round(rate)}% savings rate is a healthy sign this month.`, tone: "good" });
    } else if (income > 0) {
      out.push({ text: `Savings rate is ${Math.round(rate)}%. Reviewing recurring expenses could improve it.`, tone: "info" });
    }
    return out.slice(0, 4);
  }, [expenseCats, prevTxns, activeBudgets, rate, income]);

  const displayName = profile?.fullName?.split(" ")[0] ?? user?.email?.split("@")[0] ?? "there";

  const delta = (cur: number, prev: number) => {
    if (prev === 0) return cur > 0 ? "+100%" : "0%";
    return `${cur >= prev ? "+" : ""}${Math.round(((cur - prev) / prev) * 100)}%`;
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshAll();
    setRefreshing(false);
    toast.success("Data refreshed from the database.");
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-live="polite">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-sky-400" aria-hidden />
          <p className="text-sm text-slate-500">Loading your financial data…</p>
        </div>
      </div>
    );
  }

  if (!hasData) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Welcome to FINPILOT AI, ${displayName}`}
          description="Your financial journey starts here."
        />
        <EmptyState
          className="py-16"
          icon={<Sparkles className="h-8 w-8" />}
          title="No financial records available yet"
          description="Add your first transaction, create a budget, or import a statement. Every chart and number in FINPILOT is computed from your own records — nothing is preloaded."
        />
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild className="bg-sky-500 text-slate-950 hover:bg-sky-400">
            <Link href="/transactions">Add your first transaction</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/budgets">Create a budget</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/import">Import a statement</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${displayName}`}
        description="Live overview of your recorded finances."
        actions={
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw className={cn("mr-2 h-4 w-4", refreshing && "animate-spin")} aria-hidden />
            Refresh
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Income (this month)" value={formatCurrency(income)} icon={<ArrowUpRight className="h-5 w-5" />} tone="success" change={delta(income, prevIncome)} changePositive={income >= prevIncome} changeLabel="vs last month" />
        <StatCard label="Expenses (this month)" value={formatCurrency(expenses)} icon={<ArrowDownRight className="h-5 w-5" />} tone="danger" change={delta(expenses, prevExpenses)} changePositive={expenses <= prevExpenses} changeLabel="vs last month" />
        <StatCard label="Net Cash Flow" value={formatCurrency(net, { sign: net > 0 })} icon={<Wallet className="h-5 w-5" />} tone={net >= 0 ? "success" : "danger"} />
        <StatCard label="Savings Rate" value={income > 0 ? `${Math.round(rate)}%` : "—"} icon={<TrendingUp className="h-5 w-5" />} change={income > 0 ? (rate >= 20 ? "Healthy" : "Below 20% target") : "No income recorded"} changePositive={rate >= 20} changeLabel={income > 0 ? "benchmark" : ""} />
        <StatCard label="Budget Utilization" value={totalLimit > 0 ? `${Math.round(utilization)}%` : "—"} icon={<TrendingDown className="h-5 w-5" />} tone={utilization >= 100 ? "danger" : utilization >= 80 ? "warning" : "default"} change={totalLimit > 0 ? `${formatCurrency(totalSpent, { compact: true })} of ${formatCurrency(totalLimit, { compact: true })}` : "No budgets yet"} changeLabel={totalLimit > 0 ? "used" : ""} changePositive={utilization < 90} />
        <StatCard label="Recorded Transactions" value={String(transactions.length)} icon={<PiggyBank className="h-5 w-5" />} change={`${countObservedDailyExpensePoints(transactions)} days with expenses`} changeLabel="observed" changePositive />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardTitle>Income vs Expenses (6 months)</CardTitle>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="label" stroke="#64748b" tickLine={false} />
                <YAxis stroke="#64748b" tickLine={false} axisLine={false} tickFormatter={(v) => formatCurrency(v, { compact: true })} width={60} />
                <Tooltip content={<TooltipCard />} cursor={{ fill: "rgba(148,163,184,0.08)" }} />
                <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardTitle>Expense Breakdown (this month)</CardTitle>
          {expenseCats.length === 0 ? (
            <EmptyState title="No expenses this month" description="Record an expense to see the breakdown." />
          ) : (
            <>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={expenseCats} dataKey="amount" nameKey="category" innerRadius={55} outerRadius={85} paddingAngle={2} stroke="none">
                      {expenseCats.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<TooltipCard />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-3 space-y-1.5">
                {expenseCats.slice(0, 5).map((c, i) => (
                  <li key={c.category} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span className="h-2 w-2 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} aria-hidden />
                      {c.category}
                    </span>
                    <span className="tabular-nums text-slate-400">
                      {formatCurrency(c.amount)} · {Math.round(c.percent)}%
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" padded={false}>
          <div className="p-4 sm:p-5 sm:pb-0">
            <CardTitle
              right={
                <Button asChild variant="ghost" size="sm" className="text-sky-400 hover:text-sky-300">
                  <Link href="/transactions">View all</Link>
                </Button>
              }
            >
              Recent Transactions
            </CardTitle>
          </div>
          <div className="overflow-x-auto px-4 pb-4 sm:px-5 sm:pb-5">
            {recent.length === 0 ? (
              <EmptyState title="No transactions recorded" description="Add one from the Transactions page." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-800 hover:bg-transparent">
                    <TableHead>Description</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent.map((t) => (
                    <TableRow key={t.id} className="border-slate-800">
                      <TableCell className="max-w-[180px] truncate font-medium text-slate-200">{t.title}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="border-slate-700 text-slate-300">{t.category}</Badge>
                      </TableCell>
                      <TableCell className="text-slate-400">{formatDate(t.date)}</TableCell>
                      <TableCell className={cn("text-right font-medium tabular-nums", t.type === "income" ? "text-emerald-400" : "text-slate-200")}>
                        {t.type === "income" ? "+" : "-"}
                        {formatCurrency(t.amount)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => setEditTxn({ id: t.id, title: t.title, amount: t.amount, type: t.type, category: t.category, date: t.date, paymentMethod: t.paymentMethod ?? "UPI", notes: t.notes })}>
                            Edit
                          </Button>
                          <Button variant="ghost" size="sm" className="text-red-400 hover:text-red-300" onClick={() => setDeleteTxn({ id: t.id, title: t.title, amount: t.amount, type: t.type, category: t.category, date: t.date, paymentMethod: t.paymentMethod ?? "UPI", notes: t.notes })}>
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </Card>

        <Card>
          <CardTitle right={<span className="inline-flex items-center gap-1 text-[11px] text-slate-500"><Info className="h-3 w-3" aria-hidden /> Rule-based</span>}>
            Financial Insights
          </CardTitle>
          {insights.length === 0 ? (
            <EmptyState icon={<Sparkles className="h-6 w-6" />} title="No insights yet" description="Insights appear as you record more transactions." />
          ) : (
            <ul className="space-y-3">
              {insights.map((ins, i) => (
                <li key={i} className={cn("flex items-start gap-2 rounded-lg border p-3 text-xs leading-relaxed", ins.tone === "warn" ? "border-amber-900/60 bg-amber-950/25 text-amber-200" : ins.tone === "good" ? "border-emerald-900/60 bg-emerald-950/25 text-emerald-200" : "border-slate-800 bg-slate-800/40 text-slate-300")}>
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                  {ins.text}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[11px] text-slate-500">
            These are deterministic comparisons computed from your own records — not AI-generated advice.
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardTitle right={<Button asChild variant="ghost" size="sm" className="text-sky-400 hover:text-sky-300"><Link href="/budgets">Manage</Link></Button>}>
            Budget Overview
          </CardTitle>
          {activeBudgets.length === 0 ? (
            <EmptyState title="No budgets created" description="Start by setting your first budget." />
          ) : (
            <div className="space-y-4">
              {activeBudgets.slice(0, 4).map((b) => (
                <div key={b.id}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-200">{b.category}</span>
                    <span className="tabular-nums text-slate-400">{formatCurrency(b.spent)} / {formatCurrency(b.limit)}</span>
                  </div>
                  <ProgressBar value={b.utilization} />
                  <p className="mt-1 text-[11px] text-slate-500">
                    {b.status === "exceeded" ? `Over by ${formatCurrency(Math.abs(b.remaining))}` : `${formatCurrency(b.remaining)} left · ${Math.round(b.utilization)}% used`}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardTitle right={<Button asChild variant="ghost" size="sm" className="text-sky-400 hover:text-sky-300"><Link href="/goals">Manage</Link></Button>}>
            Savings Goals
          </CardTitle>
          {goals.length === 0 ? (
            <EmptyState title="You haven't created any savings goals" description="Create a goal to start tracking progress." />
          ) : (
            <div className="space-y-4">
              {goals.slice(0, 4).map((g) => {
                const p = goalProgress(g);
                return (
                  <div key={g.id}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-200">{g.title}</span>
                      <span className="tabular-nums text-slate-400">{formatCurrency(g.savedAmount)} / {formatCurrency(g.targetAmount)}</span>
                    </div>
                    <ProgressBar value={p.percent} tone={p.complete ? "success" : "primary"} />
                    <p className="mt-1 text-[11px] text-slate-500">
                      {p.complete ? "Goal reached" : `${Math.round(p.percent)}% · target ${formatDate(g.targetDate)}`}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <TransactionFormDialog open={!!editTxn} onOpenChange={(o) => !o && setEditTxn(null)} editing={editTxn} />
      <DeleteTransactionDialog txn={deleteTxn} onClose={() => setDeleteTxn(null)} />
    </div>
  );
}
