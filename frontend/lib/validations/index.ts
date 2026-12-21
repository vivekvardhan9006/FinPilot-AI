import { z } from "zod";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/types";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date")
  .refine((v) => !Number.isNaN(new Date(v + "T00:00:00").getTime()), "Enter a valid date");

export const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  remember: z.boolean(),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z.string().min(2, "Full name is required").max(80, "Name is too long"),
    email: z.string().min(1, "Email is required").email("Enter a valid email"),
    password: z
      .string()
      .min(8, "Use at least 8 characters")
      .regex(/[A-Za-z]/, "Include at least one letter")
      .regex(/\d/, "Include at least one number"),
    confirmPassword: z.string(),
    terms: z.literal(true, { errorMap: () => ({ message: "You must accept the terms" }) }),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
export type RegisterValues = z.infer<typeof registerSchema>;

export const transactionSchema = z
  .object({
    title: z.string().min(2, "Title is required").max(80, "Keep it under 80 characters"),
    amount: z
      .number({ invalid_type_error: "Amount is required" })
      .positive("Amount must be greater than zero")
      .max(100000000, "Amount is unrealistically large"),
    type: z.enum(["income", "expense"]),
    category: z.string().min(1, "Select a category"),
    date: isoDate,
    paymentMethod: z.enum(["UPI", "Cash", "Credit Card", "Debit Card", "Net Banking", "Auto Debit"]),
    notes: z.string().max(300, "Keep notes under 300 characters").optional(),
  })
  .refine(
    (v) => (v.type === "expense" ? (EXPENSE_CATEGORIES as readonly string[]).includes(v.category) : true),
    { path: ["category"], message: "Select a valid expense category" }
  )
  .refine(
    (v) => (v.type === "income" ? (INCOME_CATEGORIES as readonly string[]).includes(v.category) : true),
    { path: ["category"], message: "Select a valid income category" }
  );
export type TransactionValues = z.infer<typeof transactionSchema>;

export const budgetSchema = z
  .object({
    category: z.enum(EXPENSE_CATEGORIES),
    limit: z
      .number({ invalid_type_error: "Budget amount is required" })
      .positive("Budget must be greater than zero")
      .max(10000000, "Budget is unrealistically large"),
    period: z.enum(["monthly", "custom"]),
    startDate: isoDate,
    endDate: isoDate,
  })
  .refine((v) => v.endDate >= v.startDate, {
    path: ["endDate"],
    message: "End date must be after the start date",
  });
export type BudgetValues = z.infer<typeof budgetSchema>;

export const goalSchema = z.object({
  title: z.string().min(2, "Goal title is required").max(60, "Keep it under 60 characters"),
  targetAmount: z
    .number({ invalid_type_error: "Target amount is required" })
    .positive("Target must be greater than zero")
    .max(100000000, "Target is unrealistically large"),
  targetDate: isoDate.refine((d) => d >= new Date().toISOString().slice(0, 10), {
    message: "Target date cannot be in the past",
  }),
  note: z.string().max(200, "Keep the note under 200 characters").optional(),
});
export type GoalValues = z.infer<typeof goalSchema>;

export const contributionSchema = z.object({
  amount: z
    .number({ invalid_type_error: "Contribution amount is required" })
    .positive("Contribution must be greater than zero"),
  date: isoDate,
  note: z.string().max(200).optional(),
});
export type ContributionValues = z.infer<typeof contributionSchema>;

export const profileSchema = z.object({
  fullName: z.string().min(2, "Full name is required").max(80),
  email: z.string().email("Enter a valid email"),
  phone: z
    .string()
    .regex(/^$|^\+?[0-9]{10,13}$/, "Enter a valid phone number"),
  monthlyIncome: z
    .number({ invalid_type_error: "Monthly income is required" })
    .min(0, "Income cannot be negative"),
  currency: z.enum(["INR", "USD", "EUR", "GBP"]),
});
export type ProfileValues = z.infer<typeof profileSchema>;

export function passwordStrength(pw: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const labels = ["Very weak", "Weak", "Fair", "Good", "Strong"];
  return { score: score as 0 | 1 | 2 | 3 | 4, label: labels[score] };
}
