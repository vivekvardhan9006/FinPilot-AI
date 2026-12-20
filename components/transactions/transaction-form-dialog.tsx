"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, type PaymentMethod, type Transaction } from "@/types";
import { useStore } from "@/lib/store";
import { todayISO } from "@/lib/formatters";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const PAYMENT_METHODS: PaymentMethod[] = ["UPI", "Cash", "Credit Card", "Debit Card", "Net Banking", "Auto Debit"];

const schema = z
  .object({
    title: z.string().min(2, "Title is required").max(80, "Keep it under 80 characters"),
    amount: z
      .number({ invalid_type_error: "Amount is required" })
      .positive("Amount must be greater than zero")
      .max(100000000, "Amount is unrealistically large"),
    type: z.enum(["income", "expense"]),
    category: z.string().min(1, "Select a category"),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date"),
    paymentMethod: z.string().min(1, "Select a payment method"),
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

type Values = z.infer<typeof schema>;

export function TransactionFormDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing?: Transaction | null;
}) {
  const { addTransaction, updateTransaction } = useStore();
  const [type, setType] = useState<"income" | "expense">(editing?.type ?? "expense");
  const [category, setCategory] = useState<string>(editing?.category ?? "");
  const [paymentMethod, setPaymentMethod] = useState<string>(editing?.paymentMethod ?? "UPI");
  const [busy, setBusy] = useState(false);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: editing?.title ?? "",
      amount: (editing?.amount ?? "") as unknown as number,
      type: editing?.type ?? "expense",
      category: editing?.category ?? "",
      date: editing?.date ?? todayISO(),
      paymentMethod: editing?.paymentMethod ?? "UPI",
      notes: editing?.notes ?? "",
    },
  });

  React.useEffect(() => {
    if (open) {
      form.reset({
        title: editing?.title ?? "",
        amount: (editing?.amount ?? "") as unknown as number,
        type: editing?.type ?? "expense",
        category: editing?.category ?? "",
        date: editing?.date ?? todayISO(),
        paymentMethod: editing?.paymentMethod ?? "UPI",
        notes: editing?.notes ?? "",
      });
      setType(editing?.type ?? "expense");
      setCategory(editing?.category ?? "");
      setPaymentMethod(editing?.paymentMethod ?? "UPI");
    }
  }, [open, editing, form]);

  const categories = type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const submit = form.handleSubmit(async (values) => {
    setBusy(true);
    const payload = {
      title: values.title.trim(),
      amount: Math.round(values.amount * 100) / 100,
      type: values.type,
      category: values.category,
      date: values.date,
      paymentMethod: values.paymentMethod,
      notes: values.notes?.trim() || null,
    };
    const error = editing
      ? await updateTransaction(editing.id, payload)
      : await addTransaction(payload);
    setBusy(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success(editing ? "Transaction updated." : "Transaction added.");
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-800 bg-slate-900 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit transaction" : "Add transaction"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Changes are saved to your account and update the dashboard immediately."
              : "New transactions are saved to your account and update the dashboard immediately."}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={submit} noValidate>
          <div className="space-y-2">
            <Label htmlFor="txn-title">Title</Label>
            <Input id="txn-title" placeholder="e.g. Groceries" {...form.register("title")} />
            {form.formState.errors.title && (
              <p className="text-xs text-red-400">{form.formState.errors.title.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="txn-amount">Amount</Label>
              <Input
                id="txn-amount"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                {...form.register("amount", { valueAsNumber: true })}
              />
              {form.formState.errors.amount && (
                <p className="text-xs text-red-400">{form.formState.errors.amount.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="txn-type">Type</Label>
              <Select
                value={type}
                onValueChange={(v) => {
                  setType(v as "income" | "expense");
                  form.setValue("type", v as "income" | "expense");
                  setCategory("");
                  form.setValue("category", "");
                }}
              >
                <SelectTrigger id="txn-type">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="expense">Expense</SelectItem>
                  <SelectItem value="income">Income</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="txn-category">Category</Label>
              <Select
                value={category}
                onValueChange={(v) => {
                  setCategory(v);
                  form.setValue("category", v);
                }}
              >
                <SelectTrigger id="txn-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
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
              <Label htmlFor="txn-date">Date</Label>
              <Input id="txn-date" type="date" {...form.register("date")} />
              {form.formState.errors.date && (
                <p className="text-xs text-red-400">{form.formState.errors.date.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="txn-payment">Payment method</Label>
            <Select
              value={paymentMethod}
              onValueChange={(v) => {
                setPaymentMethod(v);
                form.setValue("paymentMethod", v);
              }}
            >
              <SelectTrigger id="txn-payment">
                <SelectValue placeholder="Select method" />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_METHODS.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="txn-notes">Notes (optional)</Label>
            <Textarea id="txn-notes" rows={2} placeholder="Any extra context…" {...form.register("notes")} />
            {form.formState.errors.notes && (
              <p className="text-xs text-red-400">{form.formState.errors.notes.message}</p>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-sky-500 text-slate-950 hover:bg-sky-400" disabled={busy}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
              {editing ? "Save changes" : "Add transaction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
