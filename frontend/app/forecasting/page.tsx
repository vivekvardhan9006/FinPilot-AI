"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, Database, Loader2, RefreshCw } from "lucide-react";
import { useData } from "@/lib/demo-services/data-store";
import { mlApiFetch } from "@/lib/ml-api";
import { formatCurrency } from "@/lib/formatters";
import { Card, CardTitle, EmptyState, PageHeader, StatCard } from "@/components/shared/primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Period = "7d" | "30d" | "3m";
type ForecastPoint = {
  date: string;
  historical: number | null;
  predicted: number | null;
  lower?: number | null;
  upper?: number | null;
};
type ForecastResponse = {
  status: "OK" | "INSUFFICIENT_DATA";
  model?: string;
  data_points: number;
  required?: number;
  message?: string;
  period?: Period;
  horizon_days?: number;
  total_predicted?: number;
  average_daily?: number;
  evaluation?: { mae: number; rmse: number; holdout_days: number } | null;
  evaluation_note?: string;
  points?: ForecastPoint[];
};

const PERIODS: { key: Period; label: string }[] = [
  { key: "7d", label: "Next 7 days" },
  { key: "30d", label: "Next 30 days" },
  { key: "3m", label: "Next 3 months" },
];

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium text-slate-200">{label}</p>
      {payload.map((p: any, i: number) =>
        p.value == null ? null : (
          <p key={i} style={{ color: p.color ?? p.stroke }} className="tabular-nums">
            {p.name}: {formatCurrency(p.value)}
          </p>
        )
      )}
    </div>
  );
}

export default function ForecastingPage() {
  const { transactions } = useData();
  const [period, setPeriod] = useState<Period>("30d");
  const [loading, setLoading] = useState(false);
  const [outcome, setOutcome] = useState<ForecastResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const expenseTransactions = useMemo(
    () => transactions.filter((t) => t.type === "expense"),
    [transactions]
  );
  const dataPoints = useMemo(
    () => new Set(expenseTransactions.map((t) => t.date)).size,
    [expenseTransactions]
  );

  const run = async () => {
    setLoading(true);
    setError(null);
    setOutcome(null);
    try {
      const result = await mlApiFetch<ForecastResponse>("/api/forecast/expenses", {
        period,
        transactions: transactions.map((t) => ({
          date: t.date,
          type: t.type,
          amount: t.amount,
        })),
      });
      setOutcome(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to generate forecast.");
    } finally {
      setLoading(false);
    }
  };

  const points = (outcome?.points ?? []).map((point) => ({
    ...point,
    label: new Date(`${point.date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    }),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expense Forecasting"
        description="Prophet forecasts fitted to your own recorded expense history."
        badge={<span className="rounded-md border border-emerald-800/60 bg-emerald-950/30 px-2 py-1 text-xs text-emerald-300">Prophet model</span>}
      />

      <div className="flex items-start gap-2 rounded-lg border border-slate-700 bg-slate-900/60 p-4 text-xs text-slate-300">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden />
        <p>
          Forecasts are estimates, not guarantees. The model uses only your authenticated account&apos;s
          expense transactions. It requires at least 30 distinct expense dates and will not create
          artificial transaction history to bypass that requirement.
        </p>
      </div>

      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle>Forecast Period</CardTitle>
            <div className="flex flex-wrap gap-2">
              {PERIODS.map((p) => (
                <Button
                  key={p.key}
                  size="sm"
                  variant={period === p.key ? "default" : "outline"}
                  className={cn(period === p.key && "bg-sky-500 text-slate-950 hover:bg-sky-400")}
                  onClick={() => {
                    setPeriod(p.key);
                    setOutcome(null);
                    setError(null);
                  }}
                >
                  {p.label}
                </Button>
              ))}
            </div>
          </div>
          <Button className="bg-sky-500 text-slate-950 hover:bg-sky-400" onClick={run} disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            Generate Prophet forecast
          </Button>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Your account currently has {dataPoints} distinct expense dates.
        </p>
      </Card>

      {error && (
        <Card className="border-red-900/60 bg-red-950/20">
          <p className="text-sm font-semibold text-red-300">Model service unavailable</p>
          <p className="mt-1 text-sm text-red-200/80">{error}</p>
          <p className="mt-2 text-xs text-slate-400">
            Confirm that the FastAPI service is running at NEXT_PUBLIC_ML_API_URL.
          </p>
        </Card>
      )}

      {loading && (
        <Card className="flex min-h-[200px] items-center justify-center">
          <div className="flex flex-col items-center gap-3" role="status">
            <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
            <p className="text-sm text-slate-400">Fitting Prophet to your expense history…</p>
          </div>
        </Card>
      )}

      {!outcome && !loading && !error && (
        <EmptyState
          icon={<Database className="h-6 w-6" />}
          title="No forecast generated yet"
          description="Choose a forecast period and run Prophet using your recorded expenses."
        />
      )}

      {outcome?.status === "INSUFFICIENT_DATA" && (
        <Card className="border-amber-900/60 bg-amber-950/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <p className="font-mono text-sm font-semibold text-amber-300">INSUFFICIENT_DATA</p>
              <p className="mt-1 text-sm text-amber-100/90">
                {outcome.message ?? `At least ${outcome.required ?? 30} distinct expense dates are required. Your account has ${outcome.data_points}.`}
              </p>
              <p className="mt-2 text-xs text-amber-200/70">
                Add or import real transactions. No synthetic records are generated.
              </p>
            </div>
          </div>
        </Card>
      )}

      {outcome?.status === "OK" && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard label={`Predicted ${outcome.horizon_days} days`} value={formatCurrency(outcome.total_predicted ?? 0)} icon={<span>Σ</span>} />
            <StatCard label="Average per Day" value={formatCurrency(outcome.average_daily ?? 0)} icon={<span>~</span>} />
            <StatCard label="Model" value="Prophet" icon={<span>ML</span>} changeLabel={`${outcome.data_points} observed expense dates`} />
          </div>

          <Card>
            <CardTitle>Observed vs Prophet Forecast</CardTitle>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={points}>
                  <defs>
                    <linearGradient id="histGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.32} />
                      <stop offset="100%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="predGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.30} />
                      <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#30303A" vertical={false} />
                  <XAxis dataKey="label" stroke="#858590" tickLine={false} interval="preserveStartEnd" />
                  <YAxis stroke="#858590" tickLine={false} axisLine={false} width={70} tickFormatter={(v) => formatCurrency(v, { compact: true })} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area dataKey="historical" name="Observed expenses" stroke="#0ea5e9" fill="url(#histGrad)" strokeWidth={2} connectNulls={false} />
                  <Area dataKey="predicted" name="Prophet forecast" stroke="#a78bfa" fill="url(#predGrad)" strokeWidth={2} strokeDasharray="6 3" connectNulls={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <CardTitle>Model evaluation</CardTitle>
            {outcome.evaluation ? (
              <div className="grid gap-3 sm:grid-cols-3">
                <StatCard label="MAE" value={formatCurrency(outcome.evaluation.mae)} icon={<span>±</span>} />
                <StatCard label="RMSE" value={formatCurrency(outcome.evaluation.rmse)} icon={<span>√</span>} />
                <StatCard label="Holdout days" value={String(outcome.evaluation.holdout_days)} icon={<span>#</span>} />
              </div>
            ) : (
              <p className="text-sm text-slate-400">Not enough calendar history for a stable holdout evaluation.</p>
            )}
            <p className="mt-3 text-xs text-slate-500">{outcome.evaluation_note}</p>
          </Card>
        </>
      )}
    </div>
  );
}
