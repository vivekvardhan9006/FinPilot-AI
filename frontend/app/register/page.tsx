"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FinPilotLogo } from "@/components/layout/app-shell";
import { AuthLayout } from "@/components/layout/auth-layout";
import { Loader2, Eye, EyeOff, Info } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const STRENGTH_COLORS = ["bg-red-500", "bg-red-500", "bg-amber-500", "bg-sky-500", "bg-emerald-500"];

function strengthOf(pw: string): { score: number; label: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const labels = ["Very weak", "Weak", "Fair", "Good", "Strong"];
  return { score, label: labels[score] };
}

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const strength = useMemo(() => strengthOf(password), [password]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v =
      fullName.trim().length < 2
        ? "Enter your full name."
        : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
          ? "Enter a valid email address."
          : password.length < 8
            ? "Password must be at least 8 characters."
            : !/\d/.test(password) || !/[A-Za-z]/.test(password)
              ? "Password must include at least one letter and one number."
              : password !== confirm
                ? "Passwords do not match."
                : !terms
                  ? "You must accept the terms to continue."
                  : null;
    if (v) {
      setError(v);
      return;
    }
    setError(null);
    setBusy(true);
    const { data, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    setBusy(false);
    if (authError) {
      setError(
        authError.message.includes("already registered")
          ? "An account with this email already exists. Try signing in."
          : authError.message
      );
      return;
    }
    if (data.session) {
      toast.success("Account created. Welcome to FINPILOT AI.");
      router.push("/onboarding");
    } else {
      // Email confirmation is disabled in this project, so a session is expected;
      // if the server still withholds one, tell the user the truth.
      toast.info("Account created. Please sign in to continue.");
      router.push("/login");
    }
  };

  return (
    <AuthLayout>
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <FinPilotLogo />
        <p className="text-sm text-slate-400">Create your FINPILOT AI account</p>
      </div>
      <form onSubmit={submit} className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-6" noValidate>
        {error && (
          <p role="alert" className="rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}
        <div className="space-y-2">
          <Label htmlFor="fullName">Full name</Label>
          <Input id="fullName" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your name" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPw ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters with a number"
              className="pr-10"
            />
            <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-300" aria-label={showPw ? "Hide password" : "Show password"}>
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {password.length > 0 && (
            <div className="flex items-center gap-2" aria-live="polite">
              <div className="flex flex-1 gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className={cn("h-1 flex-1 rounded-full bg-slate-700", i < strength.score && STRENGTH_COLORS[strength.score])} />
                ))}
              </div>
              <span className="text-xs text-slate-500">{strength.label}</span>
            </div>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Confirm password</Label>
          <Input id="confirm" type={showPw ? "text" : "password"} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat password" />
        </div>
        <label className="flex items-start gap-2 text-sm text-slate-400">
          <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-1 accent-sky-500" />
          <span>I accept the terms and conditions of this project.</span>
        </label>
        <Button type="submit" className="w-full bg-sky-500 text-slate-950 hover:bg-sky-400" disabled={busy}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
          {busy ? "Creating account…" : "Create account"}
        </Button>
        <p className="text-center text-sm text-slate-400">
          Already registered?{" "}
          <Link href="/login" className="font-medium text-sky-400 hover:text-sky-300">
            Sign in
          </Link>
        </p>
        <p className="flex items-start gap-2 rounded-lg border border-slate-800 bg-slate-800/40 p-3 text-[11px] text-slate-500">
          <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
          Passwords are hashed by the authentication service — they are never stored or logged in
          plain text. Your financial data starts completely empty.
        </p>
      </form>
    </AuthLayout>
  );
}
