"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Bot, Check, Copy, Plus, Send, Sparkles, Trash2, User } from "lucide-react";
import type { ChatConversation } from "@/types";
import { useData } from "@/lib/demo-services/data-store";
import { ASSISTANT_MODE, SUGGESTED_QUESTIONS, demoAssistantReply } from "@/lib/demo-services/assistant-service";
import { formatTime } from "@/lib/formatters";
import { Card, EmptyState, PageHeader } from "@/components/shared/primitives";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

function newConversation(): ChatConversation {
  const now = new Date().toISOString();
  return { id: `chat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, title: "New chat", createdAt: now, updatedAt: now, messages: [] };
}

export default function AssistantPage() {
  const { chats, setChats, transactions, budgetsWithSpend, goals, profile } = useData();
  const [activeId, setActiveId] = useState<string | null>(chats[0]?.id ?? null);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const active = useMemo(
    () => chats.find((c) => c.id === activeId) ?? null,
    [chats, activeId]
  );

  useEffect(() => {
    if (!activeId && chats.length > 0) setActiveId(chats[0].id);
  }, [activeId, chats]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [active?.messages.length, thinking]);

  const persist = (updated: ChatConversation[]) => {
    setChats(updated);
  };

  const createChat = () => {
    const c = newConversation();
    persist([c, ...chats]);
    setActiveId(c.id);
  };

  const clearConversation = () => {
    if (!active) return;
    persist(chats.map((c) => (c.id === active.id ? { ...c, messages: [], title: "New chat", updatedAt: new Date().toISOString() } : c)));
    toast.success("Conversation cleared.");
  };

  const deleteChat = (id: string) => {
    const next = chats.filter((c) => c.id !== id);
    persist(next);
    if (activeId === id) setActiveId(next[0]?.id ?? null);
    toast.success("Chat deleted.");
  };

  const send = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || thinking) return;
    let convo = active ?? newConversation();
    const userMsg = { id: `m-${Date.now()}`, role: "user" as const, content, createdAt: new Date().toISOString() };
    const withUser: ChatConversation = {
      ...convo,
      title: convo.messages.length === 0 ? content.slice(0, 40) : convo.title,
      messages: [...convo.messages, userMsg],
      updatedAt: new Date().toISOString(),
    };
    const nextChats = active
      ? chats.map((c) => (c.id === convo.id ? withUser : c))
      : [withUser, ...chats];
    persist(nextChats);
    setActiveId(withUser.id);
    if (!active) setActiveId(withUser.id);
    setInput("");
    setThinking(true);

    await new Promise((r) => setTimeout(r, 900));
    const reply = demoAssistantReply(content);
    const assistantMsg = { id: `m-${Date.now()}-a`, ...reply };
    const finished: ChatConversation = {
      ...withUser,
      messages: [...withUser.messages, assistantMsg],
      updatedAt: new Date().toISOString(),
    };
    persist(nextChats.map((c) => (c.id === finished.id ? finished : c)));
    setThinking(false);
  };

  const modeLabel = (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
        ASSISTANT_MODE === "demo"
          ? "border-amber-800/60 bg-amber-950/40 text-amber-300"
          : "border-emerald-800/60 bg-emerald-950/40 text-emerald-300"
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {ASSISTANT_MODE === "demo" ? "Demo Mode" : "Connected Mode"}
    </span>
  );

  return (
    <div className="flex h-[calc(100vh-8.5rem)] min-h-[480px] flex-col gap-4 lg:flex-row">
      {/* Chat history sidebar */}
      <aside className="w-full shrink-0 lg:w-64">
        <Card className="flex h-full flex-col p-3" padded={false}>
          <Button className="mb-3 w-full bg-sky-500 text-slate-950 hover:bg-sky-400" onClick={createChat}>
            <Plus className="mr-2 h-4 w-4" aria-hidden /> New chat
          </Button>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto">
            {chats.length === 0 ? (
              <p className="px-2 py-4 text-xs text-slate-500">No conversations yet. Start one below.</p>
            ) : (
              [...chats]
                .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
                .map((c) => (
                  <div
                    key={c.id}
                    className={cn(
                      "group flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm transition-colors",
                      c.id === activeId ? "bg-sky-500/10 text-sky-300" : "text-slate-400 hover:bg-slate-800/60"
                    )}
                  >
                    <button className="min-w-0 flex-1 truncate text-left" onClick={() => setActiveId(c.id)}>
                      {c.title}
                    </button>
                    <button
                      className="shrink-0 rounded p-1 text-slate-600 opacity-0 transition-opacity hover:text-red-400 group-hover:opacity-100"
                      onClick={() => deleteChat(c.id)}
                      aria-label={`Delete chat ${c.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                ))
            )}
          </div>
          {active && active.messages.length > 0 && (
            <Button variant="outline" size="sm" className="mt-2 w-full text-red-400 hover:text-red-300" onClick={() => setConfirmClear(true)}>
              <Trash2 className="mr-2 h-3.5 w-3.5" aria-hidden /> Clear conversation
            </Button>
          )}
        </Card>
      </aside>

      {/* Conversation area */}
      <Card className="flex min-w-0 flex-1 flex-col" padded={false}>
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/40">
              <Bot className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-100">FINPILOT AI Assistant</p>
              <p className="text-[11px] text-slate-500">AI service not connected</p>
            </div>
          </div>
          {modeLabel}
        </div>

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto p-4">
          {!active || active.messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4">
              <EmptyState
                className="border-none bg-transparent"
                icon={<Sparkles className="h-6 w-6" />}
                title="Ask about your finances"
                description="The assistant interface is ready, but the AI backend is not connected. It will not invent financial answers."
              />
              <div className="flex max-w-lg flex-wrap justify-center gap-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => send(q)}
                    className="rounded-full border border-slate-700 px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-sky-600 hover:text-sky-300"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {active.messages.map((m) => (
                <div key={m.id} className={cn("flex gap-3", m.role === "user" ? "justify-end" : "justify-start")}>
                  {m.role === "assistant" && (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-sky-400" aria-hidden>
                      <Bot className="h-4 w-4" />
                    </span>
                  )}
                  <div
                    className={cn(
                      "max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                      m.role === "user"
                        ? "rounded-br-sm bg-sky-500 text-slate-950"
                        : "rounded-bl-sm border border-slate-800 bg-slate-800/70 text-slate-200"
                    )}
                  >
                    <p className="whitespace-pre-wrap">{m.content}</p>
                    <div className={cn("mt-1 flex items-center gap-2 text-[10px]", m.role === "user" ? "text-slate-800/70 justify-end" : "text-slate-500")}>
                      <span>{formatTime(m.createdAt)}</span>
                      {m.role === "assistant" && (
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(m.content).then(
                              () => toast.success("Response copied."),
                              () => toast.error("Could not copy.")
                            );
                          }}
                          className="inline-flex items-center gap-1 rounded px-1 hover:text-slate-300"
                          aria-label="Copy response"
                        >
                          <Copy className="h-3 w-3" aria-hidden /> Copy
                        </button>
                      )}
                    </div>
                  </div>
                  {m.role === "user" && (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-700 text-slate-300" aria-hidden>
                      <User className="h-4 w-4" />
                    </span>
                  )}
                </div>
              ))}
              {thinking && (
                <div className="flex gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-sky-400" aria-hidden>
                    <Bot className="h-4 w-4" />
                  </span>
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-slate-800 bg-slate-800/70 px-4 py-3" role="status" aria-label="Assistant is typing">
                    {[0, 1, 2].map((i) => (
                      <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-500" style={{ animationDelay: `${i * 150}ms` }} aria-hidden />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-slate-800 p-3">
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Ask about your spending, budgets, or goals…"
              rows={1}
              className="max-h-32 min-h-[44px] flex-1 resize-none"
              aria-label="Message to the assistant"
            />
            <Button
              type="submit"
              size="icon"
              className="h-11 w-11 shrink-0 bg-sky-500 text-slate-950 hover:bg-sky-400"
              disabled={!input.trim() || thinking}
              aria-label="Send message"
            >
              <Send className="h-4 w-4" aria-hidden />
            </Button>
          </form>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title="Clear this conversation?"
        description="All messages in this chat will be removed. Chat history is stored locally in demo mode."
        confirmLabel="Clear conversation"
        onConfirm={clearConversation}
      />
    </div>
  );
}
