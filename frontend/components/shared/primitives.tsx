"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  badge,
  actions,
}: {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-slate-50 sm:text-2xl">
            {title}
          </h1>
          {badge}
        </div>
        {description ? (
          <p className="mt-1 text-sm text-slate-400">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card(
  props: React.HTMLAttributes<HTMLDivElement> & { padded?: boolean }
) {
  const { padded = true, className, ...rest } = props;
  return (
    <div
      className={cn(
        "rounded-xl border border-slate-800 bg-slate-900/60 shadow-sm backdrop-blur",
        padded && "p-4 sm:p-5",
        className
      )}
      {...rest}
    />
  );
}

export function CardTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
        {children}
      </h2>
      {right}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900/40 px-6 py-10 text-center",
        className
      )}
      role="status"
    >
      {icon ? <div className="mb-3 text-slate-500">{icon}</div> : null}
      <p className="text-sm font-medium text-slate-300">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-xs text-slate-500">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-[120px] flex-col items-center justify-center gap-3" role="status" aria-live="polite">
      <Loader2 className="h-6 w-6 animate-spin text-sky-400" aria-hidden />
      <p className="text-sm text-slate-400">{label}</p>
    </div>
  );
}

export function ErrorState({ message, action }: { message: string; action?: React.ReactNode }) {
  return (
    <div
      className="rounded-xl border border-red-900/50 bg-red-950/30 px-4 py-6 text-center"
      role="alert"
    >
      <p className="text-sm font-medium text-red-300">{message}</p>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export function DemoBadge({ label = "Demo data" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-800/60 bg-amber-950/40 px-2 py-0.5 text-[11px] font-medium text-amber-300">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden />
      {label}
    </span>
  );
}

export function StatCard({
  label,
  value,
  icon,
  change,
  changePositive,
  changeLabel,
  tone = "default",
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  change?: string;
  changePositive?: boolean;
  changeLabel?: string;
  tone?: "default" | "success" | "warning" | "danger";
}) {
  const toneRing: Record<string, string> = {
    default: "bg-sky-950/60 text-sky-300 ring-sky-800/60",
    success: "bg-emerald-950/60 text-emerald-300 ring-emerald-800/60",
    warning: "bg-amber-950/60 text-amber-300 ring-amber-800/60",
    danger: "bg-red-950/60 text-red-300 ring-red-800/60",
  };
  return (
    <Card className="transition-colors hover:border-slate-700">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-2 truncate text-xl font-semibold tabular-nums text-slate-50 sm:text-2xl">
            {value}
          </p>
          {change !== undefined ? (
            <p className="mt-2 flex items-center gap-1 text-xs">
              <span
                className={cn(
                  "font-semibold",
                  changePositive ? "text-emerald-400" : "text-red-400"
                )}
              >
                {change}
              </span>
              {changeLabel ? <span className="text-slate-500">{changeLabel}</span> : null}
            </p>
          ) : null}
        </div>
        <div
          className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ring-1", toneRing[tone])}
          aria-hidden
        >
          {icon}
        </div>
      </div>
    </Card>
  );
}

export function ProgressBar({
  value,
  tone = "auto",
  className,
}: {
  value: number; // 0..100
  tone?: "auto" | "primary" | "success";
  className?: string;
}) {
  const clamped = Math.min(100, Math.max(0, value));
  const color =
    tone === "success"
      ? "bg-emerald-500"
      : tone === "primary"
        ? "bg-sky-500"
        : clamped >= 100
          ? "bg-red-500"
          : clamped >= 80
            ? "bg-amber-500"
            : "bg-sky-500";
  return (
    <div
      className={cn("h-2 w-full overflow-hidden rounded-full bg-slate-800", className)}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={cn("h-full rounded-full transition-all duration-500", color)} style={{ width: `${clamped}%` }} />
    </div>
  );
}
