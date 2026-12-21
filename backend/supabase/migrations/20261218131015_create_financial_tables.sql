/*
# FINPILOT AI — core financial tables (multi-user, owner-scoped)

1. New Tables
- `financial_profiles`: one row per user (id = auth user id). Optional onboarding
  fields: full_name, currency, monthly_income, employment_category, preferences (jsonb),
  financial_objectives (jsonb), existing_savings, monthly_expense_estimate. All financial
  values are numeric and optional so a new account starts with metadata only.
- `transactions`: user financial records. amount_cents bigint (integer minor units to avoid
  float errors), type ('income'|'expense'), category, date, payment_method, notes,
  source ('manual'|'import') to distinguish hand-entered vs imported rows,
  import_batch_id (uuid, nullable) linking rows created by one CSV import.
- `budgets`: category spending limits. limit_cents bigint, period, start_date, end_date.
- `savings_goals`: target_cents, current_saved_cents (kept in sync with contributions),
  target_date, note, optional completed_at.
- `goal_contributions`: child rows of goals; amount_cents, date, note. Deleting a goal
  cascades to its contributions.

2. Modified Tables
- None. No existing user tables were present.

3. Security
- RLS enabled on every table.
- Owner-scoped CRUD policies TO authenticated using auth.uid() = user_id
  (financial_profiles uses auth.uid() = id).
- Grants: SELECT/INSERT/UPDATE/DELETE for authenticated only. No anon policies:
  unauthenticated visitors get no access to financial data.
- financial_profiles.id has no default auth.uid() on purpose: the row is created by an
  explicit upsert from the onboarding/profile flow where the client omits user-owned
  identifiers; INSERT policy checks id = auth.uid().

4. Important Notes
- Amounts are stored in integer minor units (cents/paise). All arithmetic must stay in
  integers to avoid floating-point drift.
- Indexes on (user_id, date) for transactions, (user_id) elsewhere for fast owner scoping.
- No seed data, no demo rows: new users start with zero records by design.
*/

-- financial profiles -------------------------------------------------------
CREATE TABLE IF NOT EXISTS financial_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  currency text NOT NULL DEFAULT 'INR',
  monthly_income_cents bigint CHECK (monthly_income_cents >= 0),
  employment_category text,
  preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  financial_objectives jsonb NOT NULL DEFAULT '{}'::jsonb,
  existing_savings_cents bigint CHECK (existing_savings_cents >= 0),
  monthly_expense_estimate_cents bigint CHECK (monthly_expense_estimate_cents >= 0),
  onboarded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- transactions -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  amount_cents bigint NOT NULL CHECK (amount_cents > 0),
  type text NOT NULL CHECK (type IN ('income','expense')),
  category text NOT NULL,
  date date NOT NULL,
  payment_method text,
  notes text,
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','import')),
  import_batch_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON transactions (user_id, date DESC);

-- budgets ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL,
  limit_cents bigint NOT NULL CHECK (limit_cents > 0),
  period text NOT NULL DEFAULT 'monthly' CHECK (period IN ('monthly','custom')),
  start_date date NOT NULL,
  end_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT budget_dates_valid CHECK (end_date >= start_date)
);
CREATE INDEX IF NOT EXISTS idx_budgets_user ON budgets (user_id);

-- savings goals --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS savings_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  target_cents bigint NOT NULL CHECK (target_cents > 0),
  current_saved_cents bigint NOT NULL DEFAULT 0 CHECK (current_saved_cents >= 0),
  target_date date NOT NULL,
  note text,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_goals_user ON savings_goals (user_id);

-- goal contributions ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS goal_contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  goal_id uuid NOT NULL REFERENCES savings_goals(id) ON DELETE CASCADE,
  amount_cents bigint NOT NULL CHECK (amount_cents > 0),
  date date NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_contributions_goal ON goal_contributions (goal_id);
CREATE INDEX IF NOT EXISTS idx_contributions_user ON goal_contributions (user_id);

-- RLS -----------------------------------------------------------------------
ALTER TABLE financial_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_contributions ENABLE ROW LEVEL SECURITY;

-- financial_profiles: id IS the user
DROP POLICY IF EXISTS "profiles_select_own" ON financial_profiles;
CREATE POLICY "profiles_select_own" ON financial_profiles
FOR SELECT TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON financial_profiles;
CREATE POLICY "profiles_insert_own" ON financial_profiles
FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON financial_profiles;
CREATE POLICY "profiles_update_own" ON financial_profiles
FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_delete_own" ON financial_profiles;
CREATE POLICY "profiles_delete_own" ON financial_profiles
FOR DELETE TO authenticated USING (auth.uid() = id);

-- generic owner-scoped CRUD for the four data tables
DROP POLICY IF EXISTS "transactions_select_own" ON transactions;
CREATE POLICY "transactions_select_own" ON transactions
FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "transactions_insert_own" ON transactions;
CREATE POLICY "transactions_insert_own" ON transactions
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "transactions_update_own" ON transactions;
CREATE POLICY "transactions_update_own" ON transactions
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "transactions_delete_own" ON transactions;
CREATE POLICY "transactions_delete_own" ON transactions
FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "budgets_select_own" ON budgets;
CREATE POLICY "budgets_select_own" ON budgets
FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "budgets_insert_own" ON budgets;
CREATE POLICY "budgets_insert_own" ON budgets
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "budgets_update_own" ON budgets;
CREATE POLICY "budgets_update_own" ON budgets
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "budgets_delete_own" ON budgets;
CREATE POLICY "budgets_delete_own" ON budgets
FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "goals_select_own" ON savings_goals;
CREATE POLICY "goals_select_own" ON savings_goals
FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "goals_insert_own" ON savings_goals;
CREATE POLICY "goals_insert_own" ON savings_goals
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "goals_update_own" ON savings_goals;
CREATE POLICY "goals_update_own" ON savings_goals
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "goals_delete_own" ON savings_goals;
CREATE POLICY "goals_delete_own" ON savings_goals
FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "contributions_select_own" ON goal_contributions;
CREATE POLICY "contributions_select_own" ON goal_contributions
FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "contributions_insert_own" ON goal_contributions;
CREATE POLICY "contributions_insert_own" ON goal_contributions
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "contributions_delete_own" ON goal_contributions;
CREATE POLICY "contributions_delete_own" ON goal_contributions
FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- grants: authenticated only, full CRUD on the tables the app uses
GRANT SELECT, INSERT, UPDATE, DELETE ON financial_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON budgets TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON savings_goals TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON goal_contributions TO authenticated;
