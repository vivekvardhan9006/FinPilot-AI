/*
# Tighten grants: revoke anon access to all financial tables

1. Purpose
- The default Postgres grants exposed SELECT/INSERT/UPDATE/DELETE to the anon role on
  the five financial tables. Unauthenticated visitors must have zero access to
  financial data; only authenticated, owner-scoped RLS policies should apply.

2. Changes
- REVOKE ALL privileges from anon on financial_profiles, transactions, budgets,
  savings_goals, goal_contributions.
- No policy changes; RLS owner policies remain unchanged.

3. Notes
- idempotent: revokes are safe to re-run.
*/

REVOKE ALL ON financial_profiles FROM anon;
REVOKE ALL ON transactions FROM anon;
REVOKE ALL ON budgets FROM anon;
REVOKE ALL ON savings_goals FROM anon;
REVOKE ALL ON goal_contributions FROM anon;
