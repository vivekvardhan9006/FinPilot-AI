"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FinPilotLogo } from "@/components/layout/app-shell";
import { AuthLayout } from "@/components/layout/auth-layout";
import { Loader2, ShieldCheck, Eye, EyeOff, Info } from "lucide-react";
import { toast } from "sonner";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const validate = (): string | null => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address.";
    if (password.length < 8) return "Password must be at least 8 characters.";
    return null;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = validate();
    if (v) {
      setError(v);
      return;
    }
    setError(null);
    setBusy(true);
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (authError) {
      setError(
        authError.message === "Invalid login credentials"
          ? "Invalid email or password."
          : authError.message
      );
      return;
    }
    toast.success("Signed in.");
    router.push("/dashboard");
  };

  return (
    <AuthLayout>
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <FinPilotLogo />
        <p className="text-sm text-slate-400">Sign in to your finance copilot</p>
      </div>
      <form onSubmit={submit} className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-6" noValidate>
        {error && (
          <p role="alert" className="rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}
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
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="pr-10"
            />
            <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-300" aria-label={showPw ? "Hide password" : "Show password"}>
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <Button type="submit" className="w-full bg-sky-500 text-slate-950 hover:bg-sky-400" disabled={busy}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <ShieldCheck className="mr-2 h-4 w-4" aria-hidden />}
          {busy ? "Signing in…" : "Sign in"}
        </Button>
        <p className="text-center text-sm text-slate-400">
          New to FINPILOT?{" "}
          <Link href="/register" className="font-medium text-sky-400 hover:text-sky-300">
            Create an account
          </Link>
        </p>
        <p className="flex items-start gap-2 rounded-lg border border-slate-800 bg-slate-800/40 p-3 text-[11px] text-slate-500">
          <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
          Forgot password? Email-based reset needs an email service, which is not configured yet.
          Contact the administrator if you lose access to this account.
        </p>
      </form>
    </AuthLayout>
  );
}
