"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, Loader2, SkipForward } from "lucide-react";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FinPilotLogo } from "@/components/layout/app-shell";
import { AuthLayout } from "@/components/layout/auth-layout";

const OBJECTIVES = [
  "Build an emergency fund",
  "Save for education",
  "Save for a vehicle",
  "Travel fund",
  "Reduce monthly expenses",
  "Track spending more closely",
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, loading, upsertProfile } = useStore();

  const [fullName, setFullName] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [monthlyIncome, setMonthlyIncome] = useState("");
  const [employmentCategory, setEmploymentCategory] = useState("");
  const [existingSavings, setExistingSavings] = useState("");
  const [objectives, setObjectives] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  React.useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  const save = async (finish: boolean) => {
    setBusy(true);
    const income = parseFloat(monthlyIncome);
    const savings = parseFloat(existingSavings);
    const error = await upsertProfile({
      fullName: fullName.trim() || null,
      currency,
      monthlyIncome: !Number.isNaN(income) && income >= 0 ? income : null,
      employmentCategory: employmentCategory || null,
      existingSavings: !Number.isNaN(savings) && savings >= 0 ? savings : null,
      onboarded: finish,
    });
    setBusy(false);
    if (error) {
      toast.error(error);
      return;
    }
    router.push("/dashboard");
  };

  return (
    <AuthLayout>
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <FinPilotLogo />
        <div>
          <h1 className="text-xl font-semibold text-slate-100">Welcome to FINPILOT AI</h1>
          <p className="mt-1 text-sm text-slate-400">
            Optional setup — everything here can be changed later, and skipping is fine.
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(true);
        }}
        className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/70 p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="ob-name">Full name</Label>
            <Input id="ob-name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your name" />
          </div>
          <div className="space-y-2">
            <Label>Currency</Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger aria-label="Currency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="INR">INR — Indian Rupee</SelectItem>
                <SelectItem value="USD">USD — US Dollar</SelectItem>
                <SelectItem value="EUR">EUR — Euro</SelectItem>
                <SelectItem value="GBP">GBP — British Pound</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="ob-income">Monthly income (optional)</Label>
            <Input id="ob-income" type="number" min="0" step="0.01" value={monthlyIncome} onChange={(e) => setMonthlyIncome(e.target.value)} placeholder="Leave blank if not sure" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ob-savings">Existing savings (optional)</Label>
            <Input id="ob-savings" type="number" min="0" step="0.01" value={existingSavings} onChange={(e) => setExistingSavings(e.target.value)} placeholder="Leave blank if none" />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Employment category (optional)</Label>
          <Select value={employmentCategory || undefined} onValueChange={setEmploymentCategory}>
            <SelectTrigger aria-label="Employment category">
              <SelectValue placeholder="Select…" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="salaried">Salaried</SelectItem>
              <SelectItem value="self-employed">Self-employed</SelectItem>
              <SelectItem value="student">Student</SelectItem>
              <SelectItem value="business">Business owner</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Financial objectives (optional)</Label>
          <div className="flex flex-wrap gap-2">
            {OBJECTIVES.map((o) => {
              const active = objectives.includes(o);
              return (
                <button
                  key={o}
                  type="button"
                  onClick={() => setObjectives((prev) => (active ? prev.filter((x) => x !== o) : [...prev, o]))}
                  className={
                    active
                      ? "rounded-full border border-sky-600 bg-sky-500/10 px-3 py-1.5 text-xs text-sky-300"
                      : "rounded-full border border-slate-700 px-3 py-1.5 text-xs text-slate-400 hover:border-slate-600"
                  }
                  aria-pressed={active}
                >
                  {o}
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Your account has no preloaded data. Transactions, budgets, and goals appear only when you
          create or import them.
        </p>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="submit" className="flex-1 bg-sky-500 text-slate-950 hover:bg-sky-400" disabled={busy}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <ArrowRight className="mr-2 h-4 w-4" aria-hidden />}
            Save and continue
          </Button>
          <Button type="button" variant="outline" className="flex-1" disabled={busy} onClick={() => save(true)}>
            <SkipForward className="mr-2 h-4 w-4" aria-hidden /> Skip for now
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}
