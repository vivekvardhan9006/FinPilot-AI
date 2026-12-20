import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://ddelycoymrhpjlqcxtgt.supabase.co";
const supabaseAnonKey = "sb_publishable_Gz8zQzCz5fztFkJRLbyyHQ_VcPF0HTW";

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "FINPILOT AI is not configured: missing Supabase URL or anon key. " +
      "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY before running the app."
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
