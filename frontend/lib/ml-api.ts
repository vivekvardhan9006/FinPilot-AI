import { supabase } from "@/lib/supabase/client";

const API_BASE =
  process.env.NEXT_PUBLIC_ML_API_URL?.replace(/\/$/, "") ||
  "http://127.0.0.1:8000";

export async function mlApiFetch<T>(
  path: string,
  payload: unknown
): Promise<T> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(error.message);
  const token = data.session?.access_token;
  if (!token) throw new Error("Your session has expired. Please sign in again.");

  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof result.detail === "string"
        ? result.detail
        : `Model API request failed (${response.status}).`
    );
  }
  return result as T;
}
