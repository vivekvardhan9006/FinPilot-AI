"use client";

import React, { useMemo, useState } from "react";
import { FileUp, Upload, AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { Card, CardTitle, EmptyState, PageHeader } from "@/components/shared/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Txn } from "@/lib/store";

type ImportRow = Omit<Txn, "id">;

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"' && line[i + 1] === '"' && quoted) {
      value += '"';
      i++;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      cells.push(value.trim());
      value = "";
    } else {
      value += char;
    }
  }
  cells.push(value.trim());
  return cells;
}

function parseCsv(text: string): { rows: ImportRow[]; errors: string[] } {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) return { rows: [], errors: ["The CSV must include a header and at least one transaction."] };
  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[\s-]+/g, "_"));
  const index = (names: string[]) => headers.findIndex((h) => names.includes(h));
  const titleI = index(["title", "description", "transaction", "merchant"]);
  const amountI = index(["amount", "value"]);
  const typeI = index(["type", "transaction_type"]);
  const categoryI = index(["category"]);
  const dateI = index(["date", "transaction_date"]);
  const methodI = index(["payment_method", "method"]);
  const notesI = index(["notes", "note"]);
  const errors: string[] = [];
  if ([titleI, amountI, typeI, categoryI, dateI].some((i) => i < 0)) {
    return { rows: [], errors: ["Required columns: title, amount, type, category, date. Optional: payment_method, notes."] };
  }

  const rows: ImportRow[] = [];
  lines.slice(1).forEach((line, offset) => {
    const cells = parseCsvLine(line);
    const rowNumber = offset + 2;
    const title = cells[titleI] ?? "";
    const amount = Number((cells[amountI] ?? "").replace(/[₹,$\s]/g, ""));
    const type = (cells[typeI] ?? "").toLowerCase();
    const category = cells[categoryI] ?? "";
    const rawDate = cells[dateI] ?? "";
    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : "";
    if (!title || !Number.isFinite(amount) || amount <= 0 || !["income", "expense"].includes(type) || !category || !date || Number.isNaN(new Date(`${date}T00:00:00`).getTime())) {
      errors.push(`Row ${rowNumber}: invalid title, amount, type, category, or date.`);
      return;
    }
    rows.push({
      title,
      amount,
      type: type as "income" | "expense",
      category,
      date,
      paymentMethod: methodI >= 0 ? cells[methodI] || null : null,
      notes: notesI >= 0 ? cells[notesI] || null : null,
      source: "import",
      importBatchId: null,
    });
  });
  return { rows, errors };
}

export default function ImportPage() {
  const { addTransactions } = useStore();
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const preview = useMemo(() => rows.slice(0, 8), [rows]);

  const onFile = async (file?: File) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Please choose a CSV file.");
      return;
    }
    const result = parseCsv(await file.text());
    setFileName(file.name);
    setRows(result.rows);
    setErrors(result.errors);
    if (result.rows.length) toast.success(`${result.rows.length} valid rows ready to import.`);
  };

  const importRows = async () => {
    if (!rows.length || busy) return;
    setBusy(true);
    const error = await addTransactions(rows);
    setBusy(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success(`${rows.length} transactions imported successfully.`);
    setRows([]);
    setErrors([]);
    setFileName("");
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Import Statement" description="Import real transaction records from a CSV file. No sample transactions are added." />
      <Card>
        <CardTitle>Upload CSV statement</CardTitle>
        <p className="mt-2 text-sm text-slate-400">Required columns: title, amount, type, category, date. Dates must use YYYY-MM-DD and type must be income or expense.</p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input type="file" accept=".csv,text/csv" aria-label="Choose CSV file" onChange={(e) => onFile(e.target.files?.[0])} />
          {fileName && <span className="text-xs text-slate-400">{fileName}</span>}
        </div>
      </Card>

      {errors.length > 0 && (
        <Card className="border-amber-900/60">
          <div className="flex items-center gap-2 text-amber-300"><AlertCircle className="h-4 w-4" /> CSV validation issues</div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-400">{errors.slice(0, 20).map((error, i) => <li key={i}>{error}</li>)}</ul>
          {errors.length > 20 && <p className="mt-2 text-xs text-slate-500">Showing first 20 issues.</p>}
        </Card>
      )}

      {rows.length > 0 ? (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><CardTitle>Import preview</CardTitle><p className="mt-1 text-xs text-slate-500">{rows.length} valid transactions · showing up to 8 rows</p></div>
            <Button onClick={importRows} disabled={busy} className="bg-sky-500 text-slate-950 hover:bg-sky-400"><Upload className="mr-2 h-4 w-4" />{busy ? "Importing…" : `Import ${rows.length} rows`}</Button>
          </div>
          <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-slate-800 text-xs text-slate-500"><th className="p-2">Title</th><th className="p-2">Type</th><th className="p-2">Category</th><th className="p-2">Date</th><th className="p-2 text-right">Amount</th></tr></thead><tbody>{preview.map((row, i) => <tr key={`${row.date}-${i}`} className="border-b border-slate-800/60"><td className="p-2 text-slate-200">{row.title}</td><td className="p-2 capitalize text-slate-300">{row.type}</td><td className="p-2 text-slate-300">{row.category}</td><td className="p-2 text-slate-400">{row.date}</td><td className="p-2 text-right tabular-nums text-slate-200">₹{row.amount.toFixed(2)}</td></tr>)}</tbody></table></div>
          <p className="mt-3 flex items-center gap-2 text-xs text-emerald-400"><CheckCircle2 className="h-4 w-4" /> These rows will be saved to your signed-in account.</p>
        </Card>
      ) : (
        <EmptyState icon={<FileUp className="h-6 w-6" />} title="No statement selected" description="Choose a CSV statement to validate and preview your real transactions before importing." />
      )}
    </div>
  );
}
