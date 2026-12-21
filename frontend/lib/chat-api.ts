import { supabase } from "@/lib/supabase/client";

const API_BASE =
  process.env.NEXT_PUBLIC_ML_API_URL?.replace(/\/$/, "") ||
  "http://127.0.0.1:8000";

export type ChatApiResult = {
  answer: string;
  agents_used: string[];
  sources: { title: string; organization?: string | null; url?: string | null; excerpt?: string | null }[];
  data_as_of: string;
  mode: string;
};

export async function askFinPilot(
  message: string,
  history: { role: "user" | "assistant"; content: string }[],
  conversationId: string
): Promise<ChatApiResult> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(error.message);
  const token = data.session?.access_token;
  if (!token) throw new Error("Your session has expired. Sign in again.");

  const response = await fetch(`${API_BASE}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      message,
      history: history.slice(-10),
      conversation_id: conversationId,
    }),
    cache: "no-store",
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.detail || `Chat service returned ${response.status}.`);
  }
  return payload as ChatApiResult;
}
