"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Bot, Copy, Plus, Send, Sparkles, Trash2, User, Loader2,
  BrainCircuit, BookOpen, ShieldCheck, AlertCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { useStore } from "@/lib/store";
import { askFinPilot } from "@/lib/chat-api";
import { formatTime } from "@/lib/formatters";
import { Card, EmptyState } from "@/components/shared/primitives";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
  agents_used?: string[];
};
type Conversation = {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
};
type Source = { title: string; organization?: string | null; url?: string | null; excerpt?: string | null };

const SUGGESTIONS = [
  "Summarize my recorded expenses this month",
  "Which budgets are closest to their limits?",
  "How are my savings goals progressing?",
  "Help me find patterns in my spending",
  "Can I save ₹1 lakh in the next 8 months?",
  "Explain SIPs for a beginner",
];

export default function AssistantPage() {
  const { user } = useStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [thinking, setThinking] = useState(false);
  const [sources, setSources] = useState<Source[]>([]);
  const [agents, setAgents] = useState<string[]>([]);
  const [mode, setMode] = useState<string>("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("chat_conversations")
      .select("id,title,created_at,updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(50);
    if (error) {
      toast.error("Could not load chat history. Apply the chat-history SQL migration first.");
      setLoadingHistory(false);
      return;
    }
    const rows = (data ?? []) as Conversation[];
    setConversations(rows);
    if (!activeId && rows.length) setActiveId(rows[0].id);
    setLoadingHistory(false);
  }, [user, activeId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- History is fetched asynchronously.
    loadConversations();
  }, [loadConversations]);

  const loadMessages = useCallback(async () => {
    if (!user || !activeId) {
      setMessages([]);
      return;
    }
    const { data, error } = await supabase
      .from("chat_messages")
      .select("id,role,content,created_at,agents_used")
      .eq("user_id", user.id)
      .eq("conversation_id", activeId)
      .order("created_at", { ascending: true })
      .limit(100);
    if (error) {
      toast.error("Could not load messages.");
      return;
    }
    setMessages((data ?? []) as Message[]);
  }, [user, activeId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Reset or fetch messages for the selected chat.
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, thinking]);

  const createConversation = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("chat_conversations")
      .insert({ user_id: user.id, title: "New chat" })
      .select("id,title,created_at,updated_at")
      .single();
    if (error || !data) {
      toast.error("Could not create a conversation. Check the chat-history migration.");
      return;
    }
    const row = data as Conversation;
    setConversations((old) => [row, ...old]);
    setActiveId(row.id);
    setMessages([]);
    setSources([]);
    setAgents([]);
  };

  const deleteConversation = async (id: string) => {
    if (!user) return;
    const { error } = await supabase.from("chat_conversations").delete().eq("id", id).eq("user_id", user.id);
    if (error) {
      toast.error("Could not delete conversation.");
      return;
    }
    const remaining = conversations.filter((c) => c.id !== id);
    setConversations(remaining);
    if (activeId === id) {
      setActiveId(remaining[0]?.id ?? null);
      setMessages([]);
    }
    toast.success("Conversation deleted.");
  };

  const send = async (suggested?: string) => {
    const content = (suggested ?? input).trim();
    if (!content || thinking || !user) return;
    let conversationId = activeId;

    if (!conversationId) {
      const { data, error } = await supabase
        .from("chat_conversations")
        .insert({ user_id: user.id, title: content.slice(0, 60) })
        .select("id,title,created_at,updated_at")
        .single();
      if (error || !data) {
        toast.error("Could not start chat. Apply the chat-history migration first.");
        return;
      }
      conversationId = data.id;
      setActiveId(conversationId);
      setConversations((old) => [data as Conversation, ...old]);
    }
    if (!conversationId) { toast.error("Could not start chat."); return; }

    const userRow = {
      conversation_id: conversationId,
      user_id: user.id,
      role: "user" as const,
      content,
      agents_used: [],
    };
    const { data: savedUser, error: saveError } = await supabase
      .from("chat_messages")
      .insert(userRow)
      .select("id,role,content,created_at,agents_used")
      .single();
    if (saveError || !savedUser) {
      toast.error("Could not save your message.");
      return;
    }

    const priorHistory = messages.map((m) => ({ role: m.role, content: m.content }));
    const optimistic = [...messages, savedUser as Message];
    setMessages(optimistic);
    setInput("");
    setThinking(true);
    setSources([]);
    setAgents([]);

    try {
      const result = await askFinPilot(content, priorHistory, conversationId);
      const { data: savedAssistant, error: assistantError } = await supabase
        .from("chat_messages")
        .insert({
          conversation_id: conversationId,
          user_id: user.id,
          role: "assistant",
          content: result.answer,
          agents_used: result.agents_used ?? [],
        })
        .select("id,role,content,created_at,agents_used")
        .single();

      if (assistantError || !savedAssistant) throw new Error("The answer was generated but could not be saved to chat history.");
      setMessages((old) => [...old, savedAssistant as Message]);
      setSources(result.sources ?? []);
      setAgents(result.agents_used ?? []);
      setMode(result.mode);
      await supabase.from("chat_conversations")
        .update({ title: messages.length === 0 ? content.slice(0, 60) : undefined, updated_at: new Date().toISOString() })
        .eq("id", conversationId)
        .eq("user_id", user.id);
      await loadConversations();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Chat service is unavailable.";
      toast.error(message);
      setMessages((old) => [
        ...old,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content: `I couldn't complete that request. ${message}\n\nPlease check that the FastAPI backend is running and your backend environment is configured.`,
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const clearActive = async () => {
    if (!activeId || !user) return;
    const { error } = await supabase.from("chat_messages").delete().eq("conversation_id", activeId).eq("user_id", user.id);
    if (error) toast.error("Could not clear this conversation.");
    else {
      setMessages([]);
      setSources([]);
      toast.success("Conversation cleared.");
    }
  };

  return (
    <div className="flex h-[calc(100vh-8.5rem)] min-h-[540px] flex-col gap-4 lg:flex-row">
      <aside className="w-full shrink-0 lg:w-64">
        <Card className="flex h-full flex-col p-3" padded={false}>
          <Button className="mb-3 w-full bg-sky-500 text-slate-950 hover:bg-sky-400" onClick={createConversation}>
            <Plus className="mr-2 h-4 w-4" /> New chat
          </Button>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto">
            {loadingHistory ? (
              <p className="px-2 py-4 text-xs text-slate-500">Loading conversations…</p>
            ) : conversations.length === 0 ? (
              <p className="px-2 py-4 text-xs text-slate-500">Your saved conversations will appear here.</p>
            ) : conversations.map((conversation) => (
              <div key={conversation.id} className={cn(
                "group flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm",
                conversation.id === activeId ? "bg-sky-500/10 text-sky-300" : "text-slate-400 hover:bg-slate-800/60"
              )}>
                <button className="min-w-0 flex-1 truncate text-left" onClick={() => setActiveId(conversation.id)}>
                  {conversation.title}
                </button>
                <button
                  className="rounded p-1 text-slate-600 opacity-0 hover:text-red-400 group-hover:opacity-100"
                  onClick={() => deleteConversation(conversation.id)}
                  aria-label={`Delete ${conversation.title}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          {activeId && messages.length > 0 && (
            <Button variant="outline" size="sm" className="mt-2 w-full text-red-400" onClick={clearActive}>
              <Trash2 className="mr-2 h-3.5 w-3.5" /> Clear conversation
            </Button>
          )}
        </Card>
      </aside>

      <Card className="flex min-w-0 flex-1 flex-col" padded={false}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
              <Bot className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-100">FINPILOT AI Copilot</p>
              <p className="text-[11px] text-slate-500">Personal finance · Agentic workflow · Account-aware</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-800/60 bg-emerald-950/30 px-2 py-1 text-emerald-300">
              <ShieldCheck className="h-3 w-3" /> Private account context
            </span>
            {mode && <span className="rounded-full border border-slate-700 px-2 py-1">{mode === "gemini" ? "Gemini connected" : "Rules fallback"}</span>}
          </div>
        </div>

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto p-4">
          {messages.length === 0 && !thinking ? (
            <div className="flex min-h-full flex-col items-center justify-center gap-4 py-8">
              <EmptyState
                className="border-none bg-transparent"
                icon={<Sparkles className="h-6 w-6" />}
                title="Your financial copilot"
                description="Ask about your recorded spending, budgets, goals or financial habits. Answers use your signed-in account data."
              />
              <div className="flex max-w-2xl flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((question) => (
                  <button
                    key={question}
                    onClick={() => send(question)}
                    className="rounded-full border border-slate-700 bg-slate-900/50 px-3 py-2 text-xs text-slate-300 transition-colors hover:border-sky-600 hover:text-sky-300"
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => (
                <div key={message.id} className={cn("flex gap-3", message.role === "user" ? "justify-end" : "justify-start")}>
                  {message.role === "assistant" && (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-sky-400">
                      <Bot className="h-4 w-4" />
                    </span>
                  )}
                  <div className={cn(
                    "max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
                    message.role === "user" ? "rounded-br-sm bg-sky-500 text-slate-950" : "rounded-bl-sm border border-slate-800 bg-slate-800/70 text-slate-200"
                  )}>
                    <p className="whitespace-pre-wrap">{message.content}</p>
                    {message.role === "assistant" && message.agents_used?.length ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {message.agents_used.map((agent) => (
                          <span key={agent} className="rounded-full border border-slate-700 bg-slate-900/70 px-2 py-0.5 text-[10px] text-sky-300">{agent}</span>
                        ))}
                      </div>
                    ) : null}
                    <div className={cn("mt-2 flex items-center gap-2 text-[10px]", message.role === "user" ? "justify-end text-slate-900/70" : "text-slate-500")}>
                      <span>{formatTime(message.created_at)}</span>
                      {message.role === "assistant" && (
                        <button onClick={() => navigator.clipboard.writeText(message.content).then(() => toast.success("Copied."), () => toast.error("Could not copy."))} className="inline-flex items-center gap-1 hover:text-slate-300">
                          <Copy className="h-3 w-3" /> Copy
                        </button>
                      )}
                    </div>
                  </div>
                  {message.role === "user" && (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-700 text-slate-300">
                      <User className="h-4 w-4" />
                    </span>
                  )}
                </div>
              ))}
              {thinking && (
                <div className="flex gap-3" role="status">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500/15 text-sky-400"><Bot className="h-4 w-4" /></span>
                  <div className="flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-800/70 px-4 py-3 text-xs text-slate-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Analysing your financial context…
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {sources.length > 0 && (
          <div className="border-t border-slate-800 px-4 py-3">
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-300"><BookOpen className="h-3.5 w-3.5" /> Retrieved knowledge sources</p>
            <div className="flex flex-wrap gap-2">
              {sources.map((source, i) => source.url ? (
                <a key={i} href={source.url} target="_blank" rel="noreferrer" className="rounded-md border border-slate-700 px-2 py-1 text-xs text-sky-300 hover:border-sky-600">{source.organization ? `${source.organization}: ` : ""}{source.title}</a>
              ) : (
                <span key={i} className="rounded-md border border-slate-700 px-2 py-1 text-xs text-slate-400">{source.title}</span>
              ))}
            </div>
          </div>
        )}

        <div className="border-t border-slate-800 p-3">
          <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="Ask FINPILOT about your finances…"
              rows={1}
              className="max-h-32 min-h-[46px] flex-1 resize-none"
              aria-label="Message to FINPILOT AI"
            />
            <Button type="submit" size="icon" className="h-11 w-11 shrink-0 bg-sky-500 text-slate-950 hover:bg-sky-400" disabled={!input.trim() || thinking}>
              {thinking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </form>
          <p className="mt-2 flex items-center gap-1 text-[10px] text-slate-500"><AlertCircle className="h-3 w-3" /> AI responses can be incorrect. Verify important financial decisions independently.</p>
        </div>
      </Card>
    </div>
  );
}
