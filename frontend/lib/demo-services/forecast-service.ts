import type { ForecastResult } from "@/types";

type ForecastTransaction = { type: string; date: string; amount: number };

export const MIN_DAILY_POINTS = 30;

type Period = "7d" | "30d" | "3m";
type ForecastOutcome =
  | { ok: true; dataPoints: number; result: ForecastResult }
  | { ok: false; dataPoints: number };

/** Transparent baseline forecast using only observed user expenses.
 * This is a simple moving-average estimate, not an ML model. */
export function requestForecast(
  transactions: ForecastTransaction[],
  period: Period
): ForecastOutcome {
  const expenses = transactions.filter((t) => t.type === "expense");
  const daily = new Map<string, number>();
  for (const txn of expenses) {
    daily.set(txn.date, (daily.get(txn.date) ?? 0) + txn.amount);
  }

  const observedDates = [...daily.keys()].sort();
  if (observedDates.length < MIN_DAILY_POINTS) {
    return { ok: false, dataPoints: observedDates.length };
  }

  const lastDate = new Date(`${observedDates[observedDates.length - 1]}T00:00:00`);
  const horizon = period === "7d" ? 7 : period === "30d" ? 30 : 90;
  const windowDates = observedDates.slice(-14);
  const average = windowDates.reduce((sum, date) => sum + (daily.get(date) ?? 0), 0) / windowDates.length;

  const points: ForecastResult["points"] = [];
  for (const date of observedDates.slice(-30)) {
    const parsed = new Date(`${date}T00:00:00`);
    points.push({
      label: parsed.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
      historical: daily.get(date) ?? 0,
    });
  }

  let totalPredicted = 0;
  for (let i = 1; i <= horizon; i++) {
    const future = new Date(lastDate);
    future.setDate(future.getDate() + i);
    const predicted = Math.round(average * 100) / 100;
    totalPredicted += predicted;
    points.push({
      label: future.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
      predicted,
    });
  }

  return {
    ok: true,
    dataPoints: observedDates.length,
    result: {
      periodLabel: period === "7d" ? "7 days" : period === "30d" ? "30 days" : "3 months",
      totalPredicted: Math.round(totalPredicted * 100) / 100,
      averageDaily: Math.round(average * 100) / 100,
      points,
    },
  };
}
