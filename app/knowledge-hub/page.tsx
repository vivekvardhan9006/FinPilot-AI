"use client";

import React, { useMemo, useState } from "react";
import { BookOpen, ExternalLink, Info, Search } from "lucide-react";
import type { KnowledgeArticle } from "@/types";
import { KNOWLEDGE_ARTICLES } from "@/lib/demo-services/knowledge-data";
import { Card, EmptyState, PageHeader } from "@/components/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  "All",
  "RBI Guidelines",
  "SEBI Guidelines",
  "Mutual Funds",
  "SIP and Investments",
  "Personal Finance",
  "Budgeting and Savings",
  "Financial Literacy",
] as const;

export default function KnowledgeHubPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [reading, setReading] = useState<KnowledgeArticle | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return KNOWLEDGE_ARTICLES.filter((a) => {
      if (category !== "All" && a.category !== category) return false;
      if (q && !`${a.title} ${a.description} ${a.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [search, category]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Knowledge Hub"
        description="Browse verified financial-literacy sources when the knowledge retrieval service is connected."
        
      />

      <div className="flex items-start gap-2 rounded-lg border border-amber-800/50 bg-amber-950/30 p-4 text-xs text-amber-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <p>
          <span className="font-semibold">No verified sources indexed yet.</span> This section will display
          material retrieved from official RBI, SEBI, and AMFI resources once the knowledge service is configured.
          No sample articles or fabricated citations are shown.
        </p>
      </div>

      <Card>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search knowledge articles…"
            className="pl-9"
            aria-label="Search knowledge articles"
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <Button
              key={c}
              size="sm"
              variant={category === c ? "default" : "outline"}
              className={cn(category === c && "bg-sky-500 text-slate-950 hover:bg-sky-400")}
              onClick={() => setCategory(c)}
            >
              {c}
            </Button>
          ))}
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No verified articles available"
          description="Verified RBI, SEBI, and AMFI sources will appear here after ingestion is configured."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((a) => (
            <Card key={a.id} className="flex flex-col justify-between transition-colors hover:border-slate-700">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="outline" className="border-slate-700 text-slate-300">
                    {a.category}
                  </Badge>
                  <span className="text-[10px] font-medium uppercase tracking-wide text-slate-600">Sample</span>
                </div>
                <h3 className="mt-3 font-medium leading-snug text-slate-100">{a.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{a.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">{a.sourceOrganization}</span>
                <Button variant="ghost" size="sm" className="text-sky-400 hover:text-sky-300" onClick={() => setReading(a)}>
                  Read more
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!reading} onOpenChange={(o) => !o && setReading(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto border-slate-800 bg-slate-900 sm:max-w-2xl">
          {reading && (
            <>
              <DialogHeader>
                <DialogTitle>{reading.title}</DialogTitle>
                <DialogDescription>
                  {reading.sourceOrganization}
                  {reading.publicationDate ? ` · ${reading.publicationDate}` : ""} · {reading.category}
                </DialogDescription>
              </DialogHeader>
              <p className="text-sm leading-relaxed text-slate-300">{reading.body}</p>
              <div className="rounded-lg border border-slate-800 bg-slate-800/40 p-3">
                <p className="text-xs font-medium text-slate-400">Source &amp; retrieval information</p>
                <p className="mt-1 text-xs text-slate-500">
                  Status: <span className="text-amber-300">placeholder — not retrieved from a live vector database</span>.
                  {reading.sourceUrl ? (
                    <>
                      {" "}Available at{" "}
                      <a href={reading.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300">
                        source link <ExternalLink className="h-3 w-3" aria-hidden />
                      </a>
                    </>
                  ) : (
                    " No fabricated source URL is shown."
                  )}
                </p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
