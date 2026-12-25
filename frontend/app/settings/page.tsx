"use client";

import React, { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, LogOut, ShieldCheck } from "lucide-react";
import { profileSchema, type ProfileValues } from "@/lib/validations";
import { useData } from "@/lib/demo-services/data-store";
import { Card, CardTitle, PageHeader } from "@/components/shared/primitives";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function SettingsPage() {
  const { profile, updateProfile, logout, resetDemoData, requestPasswordReset, transactions, budgets, goals } = useData();
  const [savingProfile, setSavingProfile] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: profile.fullName,
      email: profile.email,
      phone: profile.phone,
      monthlyIncome: profile.monthlyIncome,
      currency: profile.currency as ProfileValues["currency"],
    },
  });
  const currency = useWatch({ control: form.control, name: "currency" });

  const submit = form.handleSubmit(async (values) => {
    setSavingProfile(true);
    const result = await updateProfile(values);
    setSavingProfile(false);
    if (result) toast.error(result);
    else toast.success("Profile saved to your account.");
  });

  const currentPasswordPlaceholder = async () => {
    const result = await requestPasswordReset();
    if (result) toast.error(result);
    else toast.success("Password reset email sent. Check your inbox.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile & Settings"
        description="Manage your account profile and financial data stored in FINPILOT AI."
        
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardTitle>Personal Profile</CardTitle>
          <div className="mb-4 flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="bg-sky-500/20 text-lg font-semibold text-sky-300">
                {profile.fullName.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <p className="text-xs text-slate-500">
              Profile pictures require file upload infrastructure on the backend — placeholder avatar shown.
            </p>
          </div>
          <form className="space-y-4" onSubmit={submit} noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="pf-name">Full name</Label>
                <Input id="pf-name" {...form.register("fullName")} />
                {form.formState.errors.fullName && (
                  <p className="text-xs text-red-400">{form.formState.errors.fullName.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="pf-email">Email</Label>
                <Input id="pf-email" type="email" {...form.register("email")} disabled />
                {form.formState.errors.email && (
                  <p className="text-xs text-red-400">{form.formState.errors.email.message}</p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="pf-phone">Phone number</Label>
                <Input id="pf-phone" type="tel" placeholder="Not stored yet" {...form.register("phone")} disabled />
                {form.formState.errors.phone && (
                  <p className="text-xs text-red-400">{form.formState.errors.phone.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="pf-income">Monthly income (₹)</Label>
                <Input
                  id="pf-income"
                  type="number"
                  min={0}
                  {...form.register("monthlyIncome", { valueAsNumber: true })}
                />
                {form.formState.errors.monthlyIncome && (
                  <p className="text-xs text-red-400">{form.formState.errors.monthlyIncome.message}</p>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Preferred currency</Label>
              <Select
                value={currency}
                onValueChange={(v) => form.setValue("currency", v as ProfileValues["currency"])}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="INR">INR — Indian Rupee (₹)</SelectItem>
                  <SelectItem value="USD">USD — US Dollar ($)</SelectItem>
                  <SelectItem value="EUR">EUR — Euro (€)</SelectItem>
                  <SelectItem value="GBP">GBP — British Pound (£)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[11px] text-slate-500">
                Formatting is centralized; INR uses the Indian numbering system. Other currencies are
                ready to be wired to a formatter when a backend provides exchange data.
              </p>
            </div>
            <Button type="submit" className="bg-sky-500 text-slate-950 hover:bg-sky-400" disabled={savingProfile}>
              {savingProfile && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
              Save profile
            </Button>
          </form>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardTitle>Preferences</CardTitle>
            <div className="space-y-4">
              {[
                ["Budget alerts", "Notification delivery is not configured yet.", profile.notifyBudgetAlerts],
                ["Goal milestones", "Notification delivery is not configured yet.", profile.notifyGoalMilestones],
                ["Weekly summary", "Scheduled summaries are not configured yet.", profile.notifyWeeklySummary],
              ].map(([title, desc, value, onChange]) => (
                <div key={title as string} className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-200">{title as string}</p>
                    <p className="text-xs text-slate-500">{desc as string}</p>
                  </div>
                  <Switch
                    checked={value as boolean}
                    disabled
                    aria-label={`${title as string} (not configured)`}
                  />
                </div>
              ))}
            </div>
            <p className="mt-4 text-[11px] text-slate-500">
              These controls will become available when notification preferences and delivery are implemented.
            </p>
          </Card>

          <Card>
            <CardTitle>Security</CardTitle>
            <div className="space-y-3">
              <Button variant="outline" className="w-full" onClick={currentPasswordPlaceholder}>
                <ShieldCheck className="mr-2 h-4 w-4" aria-hidden /> Request password reset
              </Button>
              <div className="rounded-lg border border-slate-800 bg-slate-800/40 p-3 text-xs text-slate-400">
                <p className="font-medium text-slate-300">Session information</p>
                <p className="mt-1">Authenticated with Supabase. Your session is managed by Supabase Auth.</p>
              </div>
              <Button
                variant="outline"
                className="w-full text-red-400 hover:text-red-300"
                onClick={async () => {
                  await logout();
                  toast.success("Signed out successfully.");
                  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- Hard navigation clears in-memory account state after logout.
                  window.location.href = "/login";
                }}
              >
                <LogOut className="mr-2 h-4 w-4" aria-hidden /> Log out
              </Button>
            </div>
          </Card>

          <Card>
            <CardTitle>Financial Data</CardTitle>
            <p className="mb-3 text-xs text-slate-500">
              Your account currently has {transactions.length} transactions, {budgets.length} budgets, and{" "}
              {goals.length} savings goals stored in Supabase.
            </p>
            <Button variant="outline" className="text-red-400 hover:text-red-300" onClick={() => setConfirmReset(true)}>
              Delete all financial data
            </Button>
          </Card>

          <Card>
            <CardTitle>Account</CardTitle>
            <div className="space-y-3">
              <div className="rounded-lg border border-slate-800 bg-slate-800/40 p-3 text-xs text-slate-400">
                <p className="font-medium text-slate-300">Account information</p>
                <p className="mt-1">{profile.email} · Your authenticated FINPILOT account.</p>
              </div>
              <p className="text-xs text-slate-500">Account deletion is not available from the browser. Contact support to request deletion of your authentication account.</p>
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Delete all financial data?"
        description="This permanently deletes your transactions, budgets, savings goals, contributions, and financial profile from your account. Your login account remains active. This cannot be undone."
        confirmLabel="Delete all financial data"
        onConfirm={async () => {
          const result = await resetDemoData();
          if (result) toast.error(result);
          else toast.success("Your financial data has been deleted.");
        }}
      />


    </div>
  );
}
