export type TransactionType = "income" | "expense";

export type PaymentMethod =
  | "UPI"
  | "Cash"
  | "Credit Card"
  | "Debit Card"
  | "Net Banking"
  | "Auto Debit";

/** A transaction as displayed in the UI — mapped from the database row. */
export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
  paymentMethod: string;
  notes: string | null;
}

export const EXPENSE_CATEGORIES = [
  "Food",
  "Shopping",
  "Transportation",
  "Housing",
  "Entertainment",
  "Healthcare",
  "Education",
  "Utilities",
  "Others",
] as const;

export const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Investment Returns",
  "Interest",
  "Gift",
  "Other Income",
] as const;

export type BudgetPeriod = "monthly" | "custom";
export type BudgetStatus = "normal" | "approaching" | "exceeded";

export interface Budget {
  id: string;
  category: string;
  limit: number;
  period: BudgetPeriod;
  startDate: string;
  endDate: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string;
  note: string | null;
}

export interface GoalContribution {
  id: string;
  goalId: string;
  amount: number;
  date: string;
  note: string | null;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface ChatConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  description: string;
  category: string;
  sourceOrganization: string;
  publicationDate: string;
  sourceUrl: string;
  body: string;
}

export interface ForecastPoint {
  label: string;
  historical?: number;
  predicted?: number;
}

export interface ForecastResult {
  periodLabel: string;
  totalPredicted: number;
  averageDaily: number;
  points: ForecastPoint[];
}
