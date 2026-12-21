
import Link from "next/link";
import {
  ShieldCheck,
  BarChart3,
  Bot,
  LineChart,
  Target,
  Upload,
  Lock,
  Database,
  ArrowRight,
  Wallet,
  Coins,
} from "lucide-react";

import { FinPilotLogo } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";

const FEATURES = [
  {
    icon: Wallet,
    title: "Transaction Management",
    desc: "Record every rupee with categories, payment methods, and full CRUD control.",
  },
  {
    icon: Upload,
    title: "Statement Import",
    desc: "Upload CSV statements, review extracted rows, and confirm what gets saved.",
  },
  {
    icon: Coins,
    title: "Budgets",
    desc: "Category budgets with live utilization tracking and over-limit warnings.",
  },
  {
    icon: Target,
    title: "Savings Goals",
    desc: "Set targets, record contributions, and watch real progress accumulate.",
  },
  {
    icon: BarChart3,
    title: "Analytics",
    desc: "Income, expenses, cash flow, and category breakdowns from your own records.",
  },
  {
    icon: LineChart,
    title: "Forecasting",
    desc: "Expense forecasting gated on genuine data sufficiency — no fabricated predictions.",
  },
  {
    icon: Bot,
    title: "AI Financial Copilot",
    desc: "Grounded assistant access to your records, with honest service boundaries.",
  },
  {
    icon: Lock,
    title: "Privacy & Security",
    desc: "Row-level data isolation, hashed passwords, and server-enforced ownership.",
  },
];

function LandingContent() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <FinPilotLogo />

          <nav
            className="hidden items-center gap-6 text-sm text-slate-400 md:flex"
            aria-label="Landing navigation"
          >
            <a href="#features" className="hover:text-slate-200">
              Features
            </a>
            <a href="#how" className="hover:text-slate-200">
              How it works
            </a>
            <a href="#ai" className="hover:text-slate-200">
              AI capabilities
            </a>
            <a href="#security" className="hover:text-slate-200">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="ghost"
              className="text-slate-300 hover:text-slate-100"
            >
              <Link href="/login">Sign In</Link>
            </Button>

            <Button
              asChild
              className="bg-sky-500 text-slate-950 hover:bg-sky-400"
            >
              <Link href="/register">Get Started</Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6 sm:py-28">
        <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-sky-800/60 bg-sky-950/40 px-3 py-1 text-xs font-medium text-sky-300">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
          Your money. Your data. Your copilot.
        </p>

        <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
          FINPILOT AI — Your Agentic AI-Powered Financial Copilot
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
          Track transactions, set budgets and goals, import statements, and get
          grounded financial insight — all computed from your own verified
          records, never fabricated.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button
            asChild
            size="lg"
            className="bg-sky-500 text-slate-950 hover:bg-sky-400"
          >
            <Link href="/register">
              Get Started
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
            </Link>
          </Button>

          <Button asChild size="lg" variant="outline">
            <a href="#features">Explore Features</a>
          </Button>
        </div>

        <p className="mt-4 text-xs text-slate-600">
          New accounts start completely empty — no sample data, ever.
        </p>
      </section>

      <section id="features" className="border-t border-slate-800 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight">
            Features
          </h2>

          <p className="mt-3 text-center text-sm text-slate-400">
            Everything a personal finance copilot needs.
          </p>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 transition-colors hover:border-slate-700"
              >
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/40"
                  aria-hidden
                >
                  <feature.icon className="h-5 w-5" />
                </span>

                <h3 className="mt-4 font-semibold text-slate-100">
                  {feature.title}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="border-t border-slate-800 py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight">How it works</h2>

          <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-3">
            {[
              [
                "1. Create your account",
                "Register with email and a strong password. Your account starts empty and private.",
              ],
              [
                "2. Record your finances",
                "Add transactions manually or import statements — you review and approve every imported row.",
              ],
              [
                "3. Get grounded insight",
                "Budgets, goals, analytics, and forecasts are computed from your verified records only.",
              ],
            ].map(([title, description]) => (
              <div key={title}>
                <p className="text-sm font-semibold uppercase tracking-widest text-sky-400">
                  {title}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-400">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="ai" className="border-t border-slate-800 py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight">
            AI capabilities
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-400">
            The planned architecture uses a Qwen3 planning layer, Gemini
            conversational integration, LangGraph orchestration, Sentence
            Transformers embeddings, and Qdrant vector retrieval. Each
            capability activates only when its service is actually configured
            and verified — FINPILOT never simulates an AI response or invents
            financial figures.
          </p>
        </div>
      </section>

      <section id="security" className="border-t border-slate-800 py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight">
            Security and privacy
          </h2>

          <div className="mt-12 grid grid-cols-1 gap-5 text-left sm:grid-cols-3">
            {[
              {
                icon: Lock,
                title: "Authentication",
                desc: "Passwords are handled by Supabase Auth; sessions can be refreshed and revoked.",
              },
              {
                icon: Database,
                title: "Data isolation",
                desc: "Row-level security enforces that every query touches only your own records.",
              },
              {
                icon: ShieldCheck,
                title: "No fabrication",
                desc: "Empty accounts show empty states — the app never invents financial values.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-800 bg-slate-900/60 p-5"
              >
                <item.icon
                  className="h-5 w-5 text-sky-400"
                  aria-hidden
                />

                <h3 className="mt-3 font-semibold text-slate-100">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-800 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <FinPilotLogo />

          <p className="text-xs text-slate-600">
            FINPILOT AI — final-year project. Not investment advice.
          </p>

          <div className="flex gap-4 text-xs text-slate-400">
            <Link href="/login" className="hover:text-slate-200">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-slate-200">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function LandingPage() {
  return <LandingContent />;
}
