import { toPaise } from "@/lib/calculations/money";

/** Indian Rupee formatting, centralized so other currencies can slot in later. */
export function formatCurrency(
  amount: number,
  opts: { compact?: boolean; sign?: boolean } = {}
): string {
  const { compact = false, sign = false } = opts;
  const negative = amount < 0;
  const abs = Math.abs(amount);
  let body: string;
  if (compact && abs >= 10000000) {
    body = `${trimZeros((abs / 10000000).toFixed(2))} Cr`;
  } else if (compact && abs >= 100000) {
    body = `${trimZeros((abs / 100000).toFixed(2))} L`;
  } else if (compact && abs >= 1000) {
    body = `${trimZeros((abs / 1000).toFixed(1))}K`;
  } else {
    body = formatINR(abs);
  }
  const prefix = negative ? "-₹" : sign ? "+₹" : "₹";
  return `${prefix}${body}`;
}

function trimZeros(s: string): string {
  return s.replace(/\.0+$/, "").replace(/(\.\d*[1-9])0+$/, "$1");
}

function formatINR(abs: number): string {
  const [whole, dec] = (toPaise(abs) / 100).toFixed(2).split(".");
  const wholeN = Number(whole);
  let s = String(wholeN);
  if (s.length > 3) {
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3);
    s = rest.replace(/\B(?=(?=\d{2})+(\d{3})$)/g, ",") + "," + last3;
  }
  return dec === "00" ? s : `${s}.${dec}`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

export function formatTime(isoDateTime: string): string {
  const d = new Date(isoDateTime);
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}
