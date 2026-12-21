import { addMoney, percentOf, subtractMoney, sumMoney } from "./money";

/** Minimal structural shapes so these helpers work on any record shape
 * (database rows mapped in lib/store.tsx) without tight coupling. */
export interface TxnLike {
  type: string;
  amount: number;
  category: string;
  date: string; // yyyy-MM-dd
}
export interface BudgetLike {
  category: string;
  period?: "monthly" | "custom";
  limit: number;
  startDate: string;
  endDate: string;
}
export interface GoalLike {
  targetAmount: number;
  savedAmount: number;
}

export function inRange(txn: TxnLike, from: string, to: string): boolean {
  return txn.date >= from && txn.date <= to;
}

export function totalByType(
  transactions: TxnLike[],
  type: "income" | "expense",
  filter?: (t: TxnLike) => boolean
): number {
  return sumMoney(transactions.filter((t) => t.type === type && (!filter || filter(t))).map((t) => t.amount));
}

export function totalIncome(transactions: TxnLike[], filter?: (t: TxnLike) => boolean): number {
  return totalByType(transactions, "income", filter);
}

export function totalExpenses(transactions: TxnLike[], filter?: (t: TxnLike) => boolean): number {
  return totalByType(transactions, "expense", filter);
}

export function netCashFlow(transactions: TxnLike[], filter?: (t: TxnLike) => boolean): number {
  return subtractMoney(totalIncome(transactions, filter), totalExpenses(transactions, filter));
}

export function savingsRate(income: number, expenses: number): number {
  if (income <= 0) return 0;
  return Math.max(0, percentOf(subtractMoney(income, expenses), income));
}

export function categoryTotals(
  transactions: TxnLike[],
  type: "income" | "expense"
): { category: string; amount: number; percent: number }[] {
  const map = new Map<string, number>();
  transactions
    .filter((t) => t.type === type)
    .forEach((t) => map.set(t.category, addMoney(map.get(t.category) ?? 0, t.amount)));
  const total = sumMoney([...map.values()]);
  return [...map.entries()]
    .map(([category, amount]) => ({
      category,
      amount,
      percent: total > 0 ? percentOf(amount, total) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

const isSameMonth = (isoDate: string, ref: Date): boolean => {
  const d = new Date(isoDate + "T00:00:00");
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth();
};

export function monthlySeries(
  transactions: TxnLike[],
  monthsBack: number,
  now = new Date()
): { label: string; key: string; income: number; expenses: number; savings: number }[] {
  const out: {
    label: string;
    key: string;
    income: number;
    expenses: number;
    savings: number;
  }[] = [];
  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const inMonth = (t: TxnLike) => isSameMonth(t.date, d);
    const income = totalIncome(transactions, inMonth);
    const expenses = totalExpenses(transactions, inMonth);
    out.push({
      key,
      label:
        d.toLocaleString("en-IN", { month: "short" }) +
        (d.getFullYear() !== now.getFullYear() ? ` '${String(d.getFullYear()).slice(2)}` : ""),
      income,
      expenses,
      savings: subtractMoney(income, expenses),
    });
  }
  return out;
}

export function dailyExpenses(transactions: TxnLike[], from: string, to: string) {
  const map = new Map<string, number>();
  transactions
    .filter((t) => t.type === "expense" && inRange(t, from, to))
    .forEach((t) => map.set(t.date, addMoney(map.get(t.date) ?? 0, t.amount)));
  const out: { date: string; amount: number }[] = [];
  const cur = new Date(from + "T00:00:00");
  const end = new Date(to + "T00:00:00");
  while (cur <= end) {
    const key = cur.toISOString().slice(0, 10);
    out.push({ date: key, amount: map.get(key) ?? 0 });
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

export type BudgetStatus = "normal" | "approaching" | "exceeded";

export interface BudgetWithSpend extends BudgetLike {
  id: string;
  spent: number;
  remaining: number;
  utilization: number;
  status: BudgetStatus;
}

export function budgetSpend(budget: BudgetLike, transactions: TxnLike[]): number {
  return totalExpenses(
    transactions,
    (t) => t.category === budget.category && t.date >= budget.startDate && t.date <= budget.endDate
  );
}

export function withBudgetSpend(budget: BudgetLike & { id: string }, transactions: TxnLike[]): BudgetWithSpend {
  const spent = budgetSpend(budget, transactions);
  const remaining = subtractMoney(budget.limit, spent);
  const utilization = budget.limit > 0 ? percentOf(spent, budget.limit) : 0;
  const status: BudgetStatus =
    utilization >= 100 ? "exceeded" : utilization >= 80 ? "approaching" : "normal";
  return { ...budget, spent, remaining, utilization, status };
}

export function goalProgress(goal: GoalLike): {
  percent: number;
  remaining: number;
  complete: boolean;
} {
  const percent = goal.targetAmount > 0 ? percentOf(goal.savedAmount, goal.targetAmount) : 0;
  return {
    percent: Math.min(100, percent),
    remaining: Math.max(0, subtractMoney(goal.targetAmount, goal.savedAmount)),
    complete: goal.savedAmount >= goal.targetAmount && goal.targetAmount > 0,
  };
}

/** Counts distinct days that have at least one recorded expense. */
export function countObservedDailyExpensePoints(transactions: TxnLike[]): number {
  return new Set(transactions.filter((t) => t.type === "expense").map((t) => t.date)).size;
}
