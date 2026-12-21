"use client";

import React, { useState } from "react";
import { AlertTriangle, BrainCircuit, Loader2, RefreshCw } from "lucide-react";
import { useData } from "@/lib/demo-services/data-store";
import { mlApiFetch } from "@/lib/ml-api";
import { Card, CardTitle, StatCard } from "@/components/shared/primitives";
import { Button } from "@/components/ui/button";

type RiskResult = {
  status: "OK" | "INSUFFICIENT_DATA";
  score?: number;
  model?: string;
  experimental?: boolean;
  message?: string;
  interpretation?: string;
  model_limitations?: string[];
};

export function FinancialHealthModelCard() {
  const { transactions, budgets, goals } = useData();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RiskResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const response = await mlApiFetch<RiskResult>("/api/risk/financial-health", {
        transactions: transactions.map((t) => ({
          date: t.date,
          type: t.type,
          amount: t.amount,
        })),
        budgets: budgets.map((b) => ({ limit: b.limit })),
        goals: goals.map((g) => ({
          targetAmount: g.targetAmount,
          savedAmount: g.savedAmount,
        })),
      });
      setResult(response);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to run financial-health model.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Financial Health Model</CardTitle>
          <p className="mt-1 text-xs text-slate-400">
            Experimental XGBoost indicator based on your transaction, budget and goal history.
          </p>
        </div>
        <Button onClick={run} disabled={loading} className="bg-sky-500 text-slate-950 hover:bg-sky-400">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
          Analyse my finances
        </Button>
      </div>

      {error && (
        <div className="mt-4 rounded-md border border-red-900/60 bg-red-950/20 p-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {result?.status === "INSUFFICIENT_DATA" && (
        <div className="mt-4 flex items-start gap-2 rounded-md border border-amber-900/60 bg-amber-950/20 p-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p className="text-sm text-amber-100">{result.message}</p>
        </div>
      )}

      {result?.status === "OK" && (
        <div className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <StatCard label="Experimental health score" value={`${result.score ?? 0}/100`} icon={<BrainCircuit className="h-4 w-4" />} />
            <StatCard label="Prediction model" value="XGBoost" icon={<span>ML</span>} changeLabel="Provisional model" />
          </div>
          <div className="rounded-md border border-amber-900/50 bg-amber-950/20 p-3">
            <p className="text-xs font-semibold text-amber-300">Research / prototype limitation</p>
            <p className="mt-1 text-xs leading-relaxed text-amber-100/80">{result.interpretation}</p>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-amber-100/70">
              {(result.model_limitations ?? []).map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
        </div>
      )}
    </Card>
  );
}
