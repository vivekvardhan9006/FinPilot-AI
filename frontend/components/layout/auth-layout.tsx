"use client";

import React from "react";
import { FinPilotLogo } from "./app-shell";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10">
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}

export function AuthFooter() {
  return (
    <p className="mt-6 text-center text-xs text-slate-600">
      FINPILOT AI — secure personal finance management.
    </p>
  );
}

export { FinPilotLogo };
