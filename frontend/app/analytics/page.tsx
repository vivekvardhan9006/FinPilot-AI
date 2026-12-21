"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useData } from "@/lib/demo-services/data-store";
import {
  categoryTotals,
  dailyExpenses,
  monthlySeries,
  netCashFlow,
  savingsRate,
  totalExpenses,
  totalIncome,
} from "@/lib/calculations/finance";
import { formatCurrency, formatDate, toISODate } from "@/lib/formatters";
import { sipFutureValue as sipCalc, compoundInterest as compoundCalc } from "@/lib/calculations/money";
import { Card, CardTitle, DemoBadge, EmptyState, PageHeader, StatCard } from "@/components/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { FinancialHealthModelCard } from "@/components/analytics/financial-health-model-card";

const PIE_COLORS = ["#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#14b8a6", "#f97316", "#64748b", "#ec4899"];

type Preset = "7d" | "30d" | "3m" | "6m" | "12m" | "custom";

const PRESETS: { key: Preset; label: string }[] = [
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "3m", label: "Last 3 months" },
  { key: "6m", label: "Last 6 months" },
  { key: "12m", label: "Last 12 months" },
  { key: "custom", label: "Custom range" },
];

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium text-slate-200">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color ?? p.fill }} className="tabular-nums">
          {p.name}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const { transactions } = useData();
  const [preset, setPreset] = useState<Preset>("6m");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const range = useMemo<{ from: string; to: string }>(() => {
    const today = new Date();
    if (preset === "custom") {
      if (customFrom && customTo && customFrom <= customTo) return { from: customFrom, to: customTo };
      return { from: "1970-01-01", to: "1970-01-01" };
    }
    const to = toISODate(today);
    const d = new Date();
    if (preset === "7d") d.setDate(d.getDate() - 6);
    else if (preset === "30d") d.setDate(d.getDate() - 29);
    else if (preset === "3m") d.setMonth(d.getMonth() - 3);
    else if (preset === "6m") d.setMonth(d.getMonth() - 6);
    else d.setMonth(d.getMonth() - 12);
    return { from: toISODate(d), to };
  }, [preset, customFrom, customTo]);

  const inRangeTxns = useMemo(
    () => transactions.filter((t) => t.date >= range.from && t.date <= range.to),
    [transactions, range]
  );

  const income = totalIncome(inRangeTxns);
  const expenses = totalExpenses(inRangeTxns);
  const net = netCashFlow(inRangeTxns);
  const rate = savingsRate(income, expenses);

  const monthsBack = preset === "7d" || preset === "30d" ? 6 : preset === "custom" ? 6 : preset === "3m" ? 3 : preset === "6m" ? 6 : 12;
  const series = useMemo(() => monthlySeries(transactions, monthsBack), [transactions, monthsBack]);
  const cats = useMemo(() => categoryTotals(inRangeTxns, "expense"), [inRangeTxns]);
  const daily = useMemo(() => dailyExpenses(transactions, range.from, range.to), [transactions, range]);

  const avgMonthlyExpense = useMemo(() => {
    const active = series.filter((s) => s.expenses > 0);
    if (active.length === 0) return 0;
    return totalExpenses(transactions) / active.length;
  }, [series, transactions]);

  const health = useMemo(() => {
    const checks: { label: string; ok: boolean; detail: string }[] = [
      { label: "Savings rate ≥ 20%", ok: rate >= 20, detail: `Currently ${Math.round(rate)}% in the selected range.` },
      { label: "Positive cash flow", ok: net > 0, detail: net > 0 ? "Income exceeds expenses." : "Expenses exceed income." },
      { label: "Consistent income", ok: income > 0, detail: income > 0 ? "Income recorded in this range." : "No income in this range." },
    ];
    const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
    return { checks, score };
  }, [rate, net, income]);

  const empty = inRangeTxns.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Analytics"
        description="Deterministic calculations over your current transaction data — no AI involved here."
        badge={<DemoBadge label="Live account data" />}
      />

      <Card>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Button
                key={p.key}
                size="sm"
                variant={preset === p.key ? "default" : "outline"}
                className={cn(preset === p.key && "bg-sky-500 text-slate-950 hover:bg-sky-400")}
                onClick={() => setPreset(p.key)}
              >
                {p.label}
              </Button>
            ))}
          </div>
          {preset === "custom" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="an-from">From</Label>
                <Input id="an-from" type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="an-to">To</Label>
                <Input id="an-to" type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
              </div>
              {customFrom && customTo && customFrom > customTo && (
                <p className="text-xs text-red-400 sm:col-span-2">The start date must be before the end date.</p>
              )}
            </div>
          )}
          <p className="text-xs text-slate-500">
            {preset === "custom" && !(customFrom && customTo)
              ? "Pick a start and end date to filter charts."
              : `Showing ${formatDate(range.from)} → ${formatDate(range.to)}`}
          </p>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total Income" value={formatCurrency(income)} icon={<span aria-hidden>↑</span>} tone="success" />
        <StatCard label="Total Expenses" value={formatCurrency(expenses)} icon={<span aria-hidden>↓</span>} tone="danger" />
        <StatCard label="Net Savings" value={formatCurrency(net, { sign: net > 0 })} icon={<span aria-hidden>₹</span>} tone={net >= 0 ? "success" : "danger"} />
        <StatCard label="Savings Rate" value={`${Math.round(rate)}%`} icon={<span aria-hidden>%</span>} />
        <StatCard label="Avg Monthly Expense" value={formatCurrency(avgMonthlyExpense, { compact: true })} icon={<span aria-hidden>~</span>} />
      </div>

      {empty ? (
        <EmptyState
          className="py-16"
          title="No data in this range"
          description="Try a wider date range, or add transactions for this period."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Card>
              <CardTitle>Monthly Income vs Expenses</CardTitle>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="label" stroke="#64748b" tickLine={false} />
                    <YAxis stroke="#64748b" tickLine={false} axisLine={false} width={60} tickFormatter={(v) => formatCurrency(v, { compact: true })} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(148,163,184,0.08)" }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardTitle>Monthly Savings Trend</CardTitle>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={series}>
                    <defs>
                      <linearGradient id="savingsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#0ea5e9" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="label" stroke="#64748b" tickLine={false} />
                    <YAxis stroke="#64748b" tickLine={false} axisLine={false} width={60} tickFormatter={(v) => formatCurrency(v, { compact: true })} />
                    <Tooltip content={<ChartTooltip />} />
                    <Area dataKey="savings" name="Savings" stroke="#0ea5e9" fill="url(#savingsGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardTitle>Category-wise Expense Breakdown</CardTitle>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={cats} dataKey="amount" nameKey="category" innerRadius={50} outerRadius={85} paddingAngle={2} stroke="none">
                      {cats.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardTitle>Daily Spending Trend</CardTitle>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={daily.map((d) => ({ ...d, label: formatDate(d.date).slice(0, 6) }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="label" stroke="#64748b" tickLine={false} interval="preserveStartEnd" />
                    <YAxis stroke="#64748b" tickLine={false} axisLine={false} width={60} tickFormatter={(v) => formatCurrency(v, { compact: true })} />
                    <Tooltip content={<ChartTooltip />} labelFormatter={(_, payload) => (payload?.[0]?.payload ? formatDate(payload[0].payload.date) : "")} />
                    <Line dataKey="amount" name="Spent" stroke="#f59e0b" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Card>
              <CardTitle>Monthly Expense Comparison</CardTitle>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="label" stroke="#64748b" tickLine={false} />
                    <YAxis stroke="#64748b" tickLine={false} axisLine={false} width={60} tickFormatter={(v) => formatCurrency(v, { compact: true })} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(148,163,184,0.08)" }} />
                    <Bar dataKey="expenses" name="Expenses" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardTitle>Cash Flow Trend</CardTitle>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={series.map((s) => ({ ...s, cashflow: s.income - s.expenses }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="label" stroke="#64748b" tickLine={false} />
                    <YAxis stroke="#64748b" tickLine={false} axisLine={false} width={60} tickFormatter={(v) => formatCurrency(v, { compact: true })} />
                    <Tooltip content={<ChartTooltip />} />
                    <Line dataKey="cashflow" name="Net cash flow" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card>
            <CardTitle>Financial Health Summary</CardTitle>
            <p className="mb-4 text-xs text-slate-500">
              Transparent, rule-based checks computed from the selected range. This is not an AI assessment.
            </p>
            <div className="mb-4 flex items-center gap-4">
              <div className="relative h-16 w-16 shrink-0" aria-hidden>
                <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="#1e293b" strokeWidth="3" />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.9"
                    fill="none"
                    stroke={health.score >= 67 ? "#10b981" : health.score >= 34 ? "#f59e0b" : "#ef4444"}
                    strokeWidth="3"
                    strokeDasharray={`${health.score} 100`}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-slate-200">
                  {health.score}
                </span>
              </div>
              <ul className="flex-1 space-y-2">
                {health.checks.map((c) => (
                  <li key={c.label} className="flex items-start gap-2 text-sm">
                    <span className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", c.ok ? "bg-emerald-500" : "bg-red-500")} aria-hidden />
                    <span>
                      <span className="font-medium text-slate-200">{c.label}</span>
                      <span className="block text-xs text-slate-500">{c.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        </>
      )}

      <FinancialHealthModelCard />

      <Card>
        <CardTitle>Financial Calculators</CardTitle>
        <Tabs defaultValue="sip">
          <TabsList className="bg-slate-800">
            <TabsTrigger value="sip">SIP Calculator</TabsTrigger>
            <TabsTrigger value="compound">Compound Interest</TabsTrigger>
          </TabsList>
          <TabsContent value="sip">
            <SipCalculator />
          </TabsContent>
          <TabsContent value="compound">
            <CompoundCalculator />
          </TabsContent>
        </Tabs>
        <p className="mt-4 text-[11px] text-slate-500">
          Disclaimer: These are illustrative mathematical calculations, not guaranteed returns or
          investment advice. Consult a qualified financial advisor before investing.
        </p>
      </Card>
    </div>
  );
}

function SipCalculator() {
  const [monthly, setMonthly] = useState(5000);
  const [rate, setRate] = useState(12);
  const [years, setYears] = useState(10);

  let result = { invested: 0, estimatedReturns: 0, maturityValue: 0 };
  const valid = monthly > 0 && rate >= 0 && rate <= 40 && years > 0 && years <= 50;
  if (valid) {
    result = sipCalc(monthly, rate, years);
  }

  return (
    <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label htmlFor="sip-monthly">Monthly investment</Label>
            <span className="text-sm font-medium tabular-nums text-sky-300">{formatCurrency(monthly)}</span>
          </div>
          <Input id="sip-monthly" type="range" min={500} max={100000} step={500} value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} />
        </div>
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label htmlFor="sip-rate">Expected annual return</Label>
            <span className="text-sm font-medium tabular-nums text-sky-300">{rate}%</span>
          </div>
          <Input id="sip-rate" type="range" min={1} max={30} step={0.5} value={rate} onChange={(e) => setRate(Number(e.target.value))} />
        </div>
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label htmlFor="sip-years">Duration</Label>
            <span className="text-sm font-medium tabular-nums text-sky-300">{years} yr</span>
          </div>
          <Input id="sip-years" type="range" min={1} max={40} step={1} value={years} onChange={(e) => setYears(Number(e.target.value))} />
        </div>
      </div>
      <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-800/40 p-4">
        {[
          ["Total invested", result.invested],
          ["Estimated returns", result.estimatedReturns],
          ["Maturity value", result.maturityValue],
        ].map(([label, value], i) => (
          <div key={label as string} className={cn("flex items-center justify-between", i === 2 && "border-t border-slate-700 pt-3")}>
            <span className="text-sm text-slate-400">{label as string}</span>
            <span className={cn("font-semibold tabular-nums", i === 2 ? "text-lg text-emerald-400" : "text-slate-200")}>
              {formatCurrency(value as number)}
            </span>
          </div>
        ))}
        <p className="text-[11px] text-slate-500">
          Standard monthly SIP future-value formula with monthly compounding, contributions at the
          start of each period. Actual returns vary with market performance.
        </p>
      </div>
    </div>
  );
}

function CompoundCalculator() {
  const [principal, setPrincipal] = useState(100000);
  const [rate, setRate] = useState(8);
  const [years, setYears] = useState(5);
  const [freq, setFreq] = useState<"yearly" | "half-yearly" | "quarterly" | "monthly">("quarterly");

  const valid = principal > 0 && rate >= 0 && rate <= 40 && years > 0 && years <= 50;
  const result = valid ? compoundCalc(principal, rate, years, freq) : { principal: 0, interestEarned: 0, maturityValue: 0 };

  return (
    <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="ci-principal">Principal amount (₹)</Label>
          <Input
            id="ci-principal"
            type="number"
            min={0}
            value={principal || ""}
            onChange={(e) => setPrincipal(Number(e.target.value))}
          />
          {principal <= 0 && <p className="text-xs text-red-400">Principal must be greater than zero.</p>}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="ci-rate">Annual rate (%)</Label>
            <Input id="ci-rate" type="number" min={0} max={40} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ci-years">Duration (years)</Label>
            <Input id="ci-years" type="number" min={1} max={50} value={years} onChange={(e) => setYears(Number(e.target.value))} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="ci-freq">Compounding frequency</Label>
          <select
            id="ci-freq"
            value={freq}
            onChange={(e) => setFreq(e.target.value as typeof freq)}
            className="w-full rounded-md border border-input bg-slate-900 px-3 py-2 text-sm text-slate-200"
          >
            <option value="yearly">Yearly</option>
            <option value="half-yearly">Half-yearly</option>
            <option value="quarterly">Quarterly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
      </div>
      <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-800/40 p-4">
        {[
          ["Principal", result.principal],
          ["Interest earned", result.interestEarned],
          ["Maturity amount", result.maturityValue],
        ].map(([label, value], i) => (
          <div key={label as string} className={cn("flex items-center justify-between", i === 2 && "border-t border-slate-700 pt-3")}>
            <span className="text-sm text-slate-400">{label as string}</span>
            <span className={cn("font-semibold tabular-nums", i === 2 ? "text-lg text-emerald-400" : "text-slate-200")}>
              {formatCurrency(value as number)}
            </span>
          </div>
        ))}
        <p className="text-[11px] text-slate-500">
          Compound interest formula A = P(1 + r/n)^(nt). Assumes a fixed rate for the full duration.
        </p>
      </div>
    </div>
  );
}
