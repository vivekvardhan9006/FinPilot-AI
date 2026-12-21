import type { ChatMessage } from "@/types";

export const ASSISTANT_MODE = "demo" as const;
export const SUGGESTED_QUESTIONS = [
  "Summarize my recorded expenses",
  "How much did I spend this month?",
  "Which budget is closest to its limit?",
  "How are my savings goals progressing?",
];

/** Do not fabricate AI answers. Until an AI service is configured, clearly
 * report that the assistant backend is unavailable. */
export function demoAssistantReply(_question: string): Omit<ChatMessage, "id"> {
  return {
    role: "assistant",
    content:
      "The FINPILOT AI service is not connected yet, so I can't generate an AI response. Your financial records remain available in the Transactions, Budgets, Goals, and Analytics pages. No estimate or financial figure has been invented.",
    createdAt: new Date().toISOString(),
  };
}
