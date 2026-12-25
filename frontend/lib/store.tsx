"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";

export interface Profile {
  fullName: string | null;
  currency: string;
  monthlyIncome: number | null;
  employmentCategory: string | null;
  existingSavings: number | null;
  onboarded: boolean;
}

export interface Txn {
  id: string;
  title: string;
  amount: number; // rupees
  type: "income" | "expense";
  category: string;
  date: string; // yyyy-MM-dd
  paymentMethod: string | null;
  notes: string | null;
  source: "manual" | "import";
  importBatchId: string | null;
}

export interface Budget {
  id: string;
  category: string;
  limit: number;
  period: "monthly" | "custom";
  startDate: string;
  endDate: string;
}

export interface Goal {
  id: string;
  title: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string;
  note: string | null;
}

export interface Contribution {
  id: string;
  goalId: string;
  amount: number;
  date: string;
  note: string | null;
}

interface StoreState {
  loading: boolean;
  authError: string | null; // configuration/DB errors, not "not signed in"
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  transactions: Txn[];
  budgets: Budget[];
  goals: Goal[];
  contributions: Contribution[];
}

interface StoreActions {
  refreshAll: () => Promise<void>;
  refreshTransactions: () => Promise<void>;
  upsertProfile: (patch: Partial<Profile> & { onboarded?: boolean }) => Promise<string | null>;
  addTransaction: (t: Omit<Txn, "id" | "source" | "importBatchId">) => Promise<string | null>;
  updateTransaction: (id: string, patch: Partial<Txn>) => Promise<string | null>;
  deleteTransaction: (id: string) => Promise<string | null>;
  addTransactions: (rows: Omit<Txn, "id">[]) => Promise<string | null>;
  addBudget: (b: Omit<Budget, "id">) => Promise<string | null>;
  updateBudget: (id: string, patch: Partial<Budget>) => Promise<string | null>;
  deleteBudget: (id: string) => Promise<string | null>;
  addGoal: (g: Omit<Goal, "id" | "savedAmount"> & { savedAmount?: number }) => Promise<string | null>;
  updateGoal: (id: string, patch: Partial<Goal>) => Promise<string | null>;
  deleteGoal: (id: string) => Promise<string | null>;
  addContribution: (c: Omit<Contribution, "id">) => Promise<string | null>;
  deleteContribution: (id: string) => Promise<string | null>;
  deleteAllData: () => Promise<string | null>;
  requestPasswordReset: () => Promise<string | null>;
  signOut: () => Promise<void>;
}

type StoreValue = StoreState & StoreActions;

const StoreContext = createContext<StoreValue | null>(null);

const EMPTY: Omit<StoreState, "loading" | "authError"> = {
  session: null,
  user: null,
  profile: null,
  transactions: [],
  budgets: [],
  goals: [],
  contributions: [],
};

function dbError(e: { message?: string } | null): string {
  return e?.message ?? "The database request failed. Please try again.";
}

function mapTxn(r: Record<string, unknown>): Txn {
  return {
    id: r.id as string,
    title: r.title as string,
    amount: (r.amount_cents as number) / 100,
    type: r.type as "income" | "expense",
    category: r.category as string,
    date: r.date as string,
    paymentMethod: (r.payment_method as string) ?? null,
    notes: (r.notes as string) ?? null,
    source: (r.source as "manual" | "import") ?? "manual",
    importBatchId: (r.import_batch_id as string) ?? null,
  };
}

function toTxnRow(userId: string, t: Omit<Txn, "id" | "source" | "importBatchId">) {
  return {
    user_id: userId,
    title: t.title,
    amount_cents: Math.round(t.amount * 100),
    type: t.type,
    category: t.category,
    date: t.date,
    payment_method: t.paymentMethod,
    notes: t.notes,
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [data, setData] = React.useState(() => ({ ...EMPTY }));
  const [session, setSession] = React.useState<Session | null>(null);
  const [user, setUser] = React.useState<User | null>(null);

  const fetchAll = useCallback(async (uid: string) => {
    setAuthError(null);
    const [profileRes, txnRes, budRes, goalRes] = await Promise.all([
      supabase.from("financial_profiles").select("*").eq("id", uid).maybeSingle(),
      supabase.from("transactions").select("*").eq("user_id", uid).order("date", { ascending: false }).limit(1000),
      supabase.from("budgets").select("*").eq("user_id", uid).order("created_at", { ascending: false }).limit(500),
      supabase.from("savings_goals").select("*").eq("user_id", uid).order("created_at", { ascending: false }).limit(200),
    ]);
    const profileRow = profileRes.data;
    let contributions: Contribution[] = [];
    if (goalRes.data && goalRes.data.length > 0) {
      const { data: contribRows } = await supabase
        .from("goal_contributions")
        .select("*")
        .eq("user_id", uid)
        .order("date", { ascending: false })
        .limit(2000);
      contributions = (contribRows ?? []).map((r) => ({
        id: r.id as string,
        goalId: r.goal_id as string,
        amount: (r.amount_cents as number) / 100,
        date: r.date as string,
        note: (r.note as string) ?? null,
      }));
    }
    if (profileRes.error || txnRes.error || budRes.error || goalRes.error) {
      setAuthError(dbError(profileRes.error ?? txnRes.error ?? budRes.error ?? goalRes.error));
    }
    setData({
      session: null,
      user: null,
      profile: profileRow
        ? {
            fullName: (profileRow.full_name as string) ?? null,
            currency: (profileRow.currency as string) ?? "INR",
            monthlyIncome: profileRow.monthly_income_cents != null ? (profileRow.monthly_income_cents as number) / 100 : null,
            employmentCategory: (profileRow.employment_category as string) ?? null,
            existingSavings: profileRow.existing_savings_cents != null ? (profileRow.existing_savings_cents as number) / 100 : null,
            onboarded: !!profileRow.onboarded_at,
          }
        : null,
      transactions: (txnRes.data ?? []).map(mapTxn),
      budgets: (budRes.data ?? []).map((r) => ({
        id: r.id as string,
        category: r.category as string,
        limit: (r.limit_cents as number) / 100,
        period: (r.period as "monthly" | "custom") ?? "monthly",
        startDate: r.start_date as string,
        endDate: r.end_date as string,
      })),
      goals: (goalRes.data ?? []).map((r) => ({
        id: r.id as string,
        title: r.title as string,
        targetAmount: (r.target_cents as number) / 100,
        savedAmount: (r.current_saved_cents as number) / 100,
        targetDate: r.target_date as string,
        note: (r.note as string) ?? null,
      })),
      contributions,
    });
  }, []);

  // auth state
  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data: { session: s }, error }) => {
        if (error) setAuthError(error.message);
        setSession(s);
        setUser(s?.user ?? null);
        setLoading(false);
      })
      .catch((e: Error) => {
        setAuthError(e.message);
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (!s) setData({ ...EMPTY });
    });
    return () => subscription.unsubscribe();
  }, []);

  // load data on sign-in
  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Sync account data when authentication changes.
      fetchAll(user.id);
    } else {
      setData({ ...EMPTY });
    }
  }, [user, fetchAll]);

  const refreshAll = useCallback(async () => {
    if (user) await fetchAll(user.id);
  }, [user, fetchAll]);

  const refreshTransactions = useCallback(async () => {
    if (!user) return;
    setAuthError(null);
    const { data: rows, error } = await supabase
      .from("transactions")
      .select("*")
      .eq("user_id", user.id)
      .order("date", { ascending: false })
      .limit(1000);
    if (error) {
      setAuthError(dbError(error));
      return;
    }
    setData((d) => ({ ...d, transactions: (rows ?? []).map(mapTxn) }));
  }, [user]);

  const upsertProfile = useCallback<StoreActions["upsertProfile"]>(
    async (patch) => {
      if (!user) return "You must be signed in.";
      setAuthError(null);
      const row: Record<string, unknown> = { id: user.id, updated_at: new Date().toISOString() };
      if (patch.fullName !== undefined) row.full_name = patch.fullName;
      if (patch.currency !== undefined) row.currency = patch.currency;
      if (patch.monthlyIncome !== undefined) row.monthly_income_cents = patch.monthlyIncome == null ? null : Math.round(patch.monthlyIncome * 100);
      if (patch.employmentCategory !== undefined) row.employment_category = patch.employmentCategory;
      if (patch.existingSavings !== undefined) row.existing_savings_cents = patch.existingSavings == null ? null : Math.round(patch.existingSavings * 100);
      if (patch.onboarded) row.onboarded_at = new Date().toISOString();
      const { error } = await supabase.from("financial_profiles").upsert(row);
      if (error) return dbError(error);
      await fetchAll(user.id);
      return null;
    },
    [user, fetchAll]
  );

  const addTransaction = useCallback<StoreActions["addTransaction"]>(
    async (t) => {
      if (!user) return "You must be signed in.";
      setAuthError(null);
      const { error } = await supabase.from("transactions").insert(toTxnRow(user.id, t));
      if (error) return dbError(error);
      await refreshTransactions();
      return null;
    },
    [user, refreshTransactions]
  );

  const updateTransaction = useCallback<StoreActions["updateTransaction"]>(
    async (id, patch) => {
      if (!user) return "You must be signed in.";
      setAuthError(null);
      const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (patch.title !== undefined) row.title = patch.title;
      if (patch.amount !== undefined) row.amount_cents = Math.round(patch.amount * 100);
      if (patch.type !== undefined) row.type = patch.type;
      if (patch.category !== undefined) row.category = patch.category;
      if (patch.date !== undefined) row.date = patch.date;
      if (patch.paymentMethod !== undefined) row.payment_method = patch.paymentMethod;
      if (patch.notes !== undefined) row.notes = patch.notes;
      const { error } = await supabase.from("transactions").update(row).eq("id", id).eq("user_id", user.id);
      if (error) return dbError(error);
      await refreshTransactions();
      return null;
    },
    [user, refreshTransactions]
  );

  const deleteTransaction = useCallback<StoreActions["deleteTransaction"]>(
    async (id) => {
      if (!user) return "You must be signed in.";
      setAuthError(null);
      const { error } = await supabase.from("transactions").delete().eq("id", id).eq("user_id", user.id);
      if (error) return dbError(error);
      await refreshTransactions();
      return null;
    },
    [user, refreshTransactions]
  );

  const addTransactions = useCallback<StoreActions["addTransactions"]>(
    async (rows) => {
      if (!user) return "You must be signed in.";
      setAuthError(null);
      const batchId = crypto.randomUUID();
      const payload = rows.map((t) => ({
        ...toTxnRow(user.id, {
          title: t.title,
          amount: t.amount,
          type: t.type,
          category: t.category,
          date: t.date,
          paymentMethod: t.paymentMethod,
          notes: t.notes,
        }),
        source: "import" as const,
        import_batch_id: batchId,
      }));
      const { error } = await supabase.from("transactions").insert(payload);
      if (error) return dbError(error);
      await refreshTransactions();
      return null;
    },
    [user, refreshTransactions]
  );

  const addBudget = useCallback<StoreActions["addBudget"]>(
    async (b) => {
      if (!user) return "You must be signed in.";
      setAuthError(null);
      const { error } = await supabase.from("budgets").insert({
        user_id: user.id,
        category: b.category,
        limit_cents: Math.round(b.limit * 100),
        period: b.period,
        start_date: b.startDate,
        end_date: b.endDate,
      });
      if (error) return dbError(error);
      await fetchAll(user.id);
      return null;
    },
    [user, fetchAll]
  );

  const updateBudget = useCallback<StoreActions["updateBudget"]>(
    async (id, patch) => {
      if (!user) return "You must be signed in.";
      setAuthError(null);
      const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (patch.category !== undefined) row.category = patch.category;
      if (patch.limit !== undefined) row.limit_cents = Math.round(patch.limit * 100);
      if (patch.period !== undefined) row.period = patch.period;
      if (patch.startDate !== undefined) row.start_date = patch.startDate;
      if (patch.endDate !== undefined) row.end_date = patch.endDate;
      const { error } = await supabase.from("budgets").update(row).eq("id", id).eq("user_id", user.id);
      if (error) return dbError(error);
      await fetchAll(user.id);
      return null;
    },
    [user, fetchAll]
  );

  const deleteBudget = useCallback<StoreActions["deleteBudget"]>(
    async (id) => {
      if (!user) return "You must be signed in.";
      setAuthError(null);
      const { error } = await supabase.from("budgets").delete().eq("id", id).eq("user_id", user.id);
      if (error) return dbError(error);
      await fetchAll(user.id);
      return null;
    },
    [user, fetchAll]
  );

  const addGoal = useCallback<StoreActions["addGoal"]>(
    async (g) => {
      if (!user) return "You must be signed in.";
      setAuthError(null);
      const { data: inserted, error } = await supabase
        .from("savings_goals")
        .insert({
          user_id: user.id,
          title: g.title,
          target_cents: Math.round(g.targetAmount * 100),
          target_date: g.targetDate,
          note: g.note,
          current_saved_cents: 0,
        })
        .select("id")
        .single();
      if (error) return dbError(error);
      if (g.savedAmount && g.savedAmount > 0 && inserted) {
        const initialCents = Math.round(g.savedAmount * 100);
        const { error: cErr } = await supabase.from("goal_contributions").insert({
          user_id: user.id,
          goal_id: inserted.id,
          amount_cents: initialCents,
          date: new Date().toISOString().slice(0, 10),
          note: "Initial saved amount",
        });
        if (cErr) {
          await supabase.from("savings_goals").delete().eq("id", inserted.id).eq("user_id", user.id);
          return dbError(cErr);
        }
        const { error: savedError } = await supabase
          .from("savings_goals")
          .update({ current_saved_cents: initialCents, updated_at: new Date().toISOString() })
          .eq("id", inserted.id)
          .eq("user_id", user.id);
        if (savedError) {
          await supabase.from("goal_contributions").delete().eq("goal_id", inserted.id).eq("user_id", user.id);
          await supabase.from("savings_goals").delete().eq("id", inserted.id).eq("user_id", user.id);
          return dbError(savedError);
        }
      }
      await fetchAll(user.id);
      return null;
    },
    [user, fetchAll]
  );

  const updateGoal = useCallback<StoreActions["updateGoal"]>(
    async (id, patch) => {
      if (!user) return "You must be signed in.";
      setAuthError(null);
      const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (patch.title !== undefined) row.title = patch.title;
      if (patch.targetAmount !== undefined) row.target_cents = Math.round(patch.targetAmount * 100);
      if (patch.targetDate !== undefined) row.target_date = patch.targetDate;
      if (patch.note !== undefined) row.note = patch.note;
      const { error } = await supabase.from("savings_goals").update(row).eq("id", id).eq("user_id", user.id);
      if (error) return dbError(error);
      await fetchAll(user.id);
      return null;
    },
    [user, fetchAll]
  );

  const deleteGoal = useCallback<StoreActions["deleteGoal"]>(
    async (id) => {
      if (!user) return "You must be signed in.";
      setAuthError(null);
      const { error } = await supabase.from("savings_goals").delete().eq("id", id).eq("user_id", user.id);
      if (error) return dbError(error);
      await fetchAll(user.id);
      return null;
    },
    [user, fetchAll]
  );

  const addContribution = useCallback<StoreActions["addContribution"]>(
    async (c) => {
      if (!user) return "You must be signed in.";
      setAuthError(null);
      // fetch goal to keep current_saved_cents consistent with contributions
      const { data: goal, error: gErr } = await supabase
        .from("savings_goals")
        .select("current_saved_cents")
        .eq("id", c.goalId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (gErr) return dbError(gErr);
      if (!goal) return "Goal not found.";
      const newSaved = (goal.current_saved_cents as number) + Math.round(c.amount * 100);
      const { data: insertedContribution, error: iErr } = await supabase
        .from("goal_contributions")
        .insert({
          user_id: user.id,
          goal_id: c.goalId,
          amount_cents: Math.round(c.amount * 100),
          date: c.date,
          note: c.note,
        })
        .select("id")
        .single();
      if (iErr) return dbError(iErr);
      const { error: uErr } = await supabase
        .from("savings_goals")
        .update({ current_saved_cents: newSaved, updated_at: new Date().toISOString() })
        .eq("id", c.goalId)
        .eq("user_id", user.id);
      if (uErr) {
        if (insertedContribution?.id) {
          await supabase.from("goal_contributions").delete().eq("id", insertedContribution.id).eq("user_id", user.id);
        }
        return dbError(uErr);
      }
      await fetchAll(user.id);
      return null;
    },
    [user, fetchAll]
  );

  const deleteContribution = useCallback<StoreActions["deleteContribution"]>(
    async (id) => {
      if (!user) return "You must be signed in.";
      setAuthError(null);
      const { data: contrib, error: cErr } = await supabase
        .from("goal_contributions")
        .select("goal_id, amount_cents")
        .eq("id", id)
        .eq("user_id", user.id)
        .maybeSingle();
      if (cErr) return dbError(cErr);
      if (!contrib) return "Contribution not found.";

      const { data: goal, error: gErr } = await supabase
        .from("savings_goals")
        .select("current_saved_cents")
        .eq("id", contrib.goal_id as string)
        .eq("user_id", user.id)
        .maybeSingle();
      if (gErr) return dbError(gErr);
      if (!goal) return "The savings goal for this contribution no longer exists.";

      const previousSaved = goal.current_saved_cents as number;
      const nextSaved = Math.max(0, previousSaved - (contrib.amount_cents as number));
      const { error: updateError } = await supabase
        .from("savings_goals")
        .update({ current_saved_cents: nextSaved, updated_at: new Date().toISOString() })
        .eq("id", contrib.goal_id as string)
        .eq("user_id", user.id);
      if (updateError) return dbError(updateError);

      const { error: deleteError } = await supabase
        .from("goal_contributions")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);
      if (deleteError) {
        // Compensate if the contribution row could not be removed.
        await supabase
          .from("savings_goals")
          .update({ current_saved_cents: previousSaved, updated_at: new Date().toISOString() })
          .eq("id", contrib.goal_id as string)
          .eq("user_id", user.id);
        return dbError(deleteError);
      }

      await fetchAll(user.id);
      return null;
    },
    [user, fetchAll]
  );

  const deleteAllData = useCallback<StoreActions["deleteAllData"]>(async () => {
    if (!user) return "You must be signed in.";
    setAuthError(null);

    // Every deletion is explicitly scoped to the authenticated user.
    // financial_profiles is keyed by id, not user_id.
    const ownedTables = ["goal_contributions", "transactions", "budgets", "savings_goals"] as const;
    for (const table of ownedTables) {
      const { error } = await supabase.from(table).delete().eq("user_id", user.id);
      if (error) return dbError(error);
    }

    const { error: profileError } = await supabase
      .from("financial_profiles")
      .delete()
      .eq("id", user.id);
    if (profileError) return dbError(profileError);

    await fetchAll(user.id);
    return null;
  }, [user, fetchAll]);

  const requestPasswordReset = useCallback(async () => {
    if (!user?.email) return "No email address is associated with this account.";
    const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return error ? dbError(error) : null;
  }, [user]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setData({ ...EMPTY });
  }, []);

  const value = useMemo<StoreValue>(
    () => ({
      loading,
      authError,
      ...data,
      session,
      user,
      refreshAll,
      refreshTransactions,
      upsertProfile,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addTransactions,
      addBudget,
      updateBudget,
      deleteBudget,
      addGoal,
      updateGoal,
      deleteGoal,
      addContribution,
      deleteContribution,
      deleteAllData,
      requestPasswordReset,
      signOut,
    }),
    [
      loading,
      authError,
      session,
      user,
      data,
      refreshAll,
      refreshTransactions,
      upsertProfile,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addTransactions,
      addBudget,
      updateBudget,
      deleteBudget,
      addGoal,
      updateGoal,
      deleteGoal,
      addContribution,
      deleteContribution,
      deleteAllData,
      requestPasswordReset,
      signOut,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
