"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { withBudgetSpend } from "@/lib/calculations/finance";
import type { ChatConversation } from "@/types";

/** Compatibility adapter for pages being migrated from the old demo store.
 * Financial records always come from the authenticated Supabase store. */
export function useData() {
  const store = useStore();
  const [chats, setChats] = useState<ChatConversation[]>([]);

  const budgetsWithSpend = useMemo(
    () => store.budgets.map((budget) => withBudgetSpend(budget, store.transactions)),
    [store.budgets, store.transactions]
  );

  const profile = {
    fullName: store.profile?.fullName ?? "",
    email: store.user?.email ?? "",
    phone: "",
    monthlyIncome: store.profile?.monthlyIncome ?? 0,
    currency: store.profile?.currency ?? "INR",
    notifyBudgetAlerts: false,
    notifyGoalMilestones: false,
    notifyWeeklySummary: false,
  };

  const updateProfile = async (patch: object) => {
    const values = patch as Record<string, unknown>;
    const result = await store.upsertProfile({
      ...(typeof values.fullName === "string" ? { fullName: values.fullName } : {}),
      ...(typeof values.monthlyIncome === "number" && Number.isFinite(values.monthlyIncome)
        ? { monthlyIncome: values.monthlyIncome }
        : {}),
      ...(typeof values.currency === "string" ? { currency: values.currency } : {}),
    });
    return result;
  };

  return {
    ...store,
    profile,
    chats,
    setChats,
    budgetsWithSpend,
    updateProfile,
    logout: store.signOut,
    resetDemoData: store.deleteAllData,
    requestPasswordReset: store.requestPasswordReset,
  };
}
