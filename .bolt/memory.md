# Project memory

## Product intent & audience

- FINPILOT AI: a complete, multi-page personal finance management frontend (final-year project demo), intended to later connect to a real Python FastAPI/PostgreSQL/LangGraph/RAG/Prophet/XGBoost backend.
- Modules: login/register, dashboard, transactions, budgets, goals, analytics (with SIP & compound-interest calculators), forecasting, AI assistant, knowledge hub, profile/settings.
- Everything is frontend demo mode; backend-touching features use labelled demo operations or honest "unavailable" states with integration-ready service methods. No fake claims of AI/ML/auth/backend capability.
- Audience: the project owner demonstrating functionality and consistency; polish and honesty matter more than decoration.

## Brand personality & voice

- Fintech-professional, trustworthy, honest. Demo/sample content is always explicitly labelled.
- Insights and assistant answers framed as demo/rule-based, never as guaranteed advice.
- Financial calculators display an illustrative-only disclaimer (not investment advice).

## Visual design & UX direction

- Dark-navy fintech theme with collapsible desktop sidebar, mobile drawer nav, top bar with search, real-state-derived notifications, profile dropdown.
- shadcn/ui components, Tailwind, Lucide icons (also for logos); no extra UI/icon packages.
- Consistent patterns: confirmation dialogs before destructive actions, toast notifications, empty/loading/error states, pagination, filter/sort/tab/tooltip interactivity everywhere; no dead buttons or `href="#"` actions.
- Charts: income-vs-expense and category donut on dashboard; six analytics charts with date-range presets + custom range.
- Fully responsive, no hydration errors (mind "use client" directives and server-attribute mismatches).

## Decisions, constraints & rationale

- Layered architecture: `lib/api`, `lib/calculations`, `lib/validations`, `lib/formatters`, `lib/demo-services`; `types/` per entity; shared hooks (`use-transactions`, etc.).
- Single shared data-store context — all pages reflect one source of truth (transaction edits update dashboard, budgets, analytics, assistant instantly).
- Demo data persists via a persistence adapter (survives refresh, not regenerated per load) and is resettable; kept separate from future real backend data.
- Env-variable flag planned to switch demo mode vs backend mode; centralized API client with per-domain service functions (auth, transactions, budgets, goals, dashboard, analytics, forecasting, assistant, knowledge).
- Monetary math in integer minor units (paise) to avoid float errors; ₹ + Indian numbering formatting, centralized formatter for multi-currency support.
- Deterministic TypeScript calculation utilities (net cash flow, savings rate, budget utilization, goal completion, category totals, SIP, compound interest). Assistant never invents totals — reads app data.
- Forecasting gates on 30 days of observed data (`INSUFFICIENT_DATA` otherwise) — no fabricated history.
- Security: Zod validation, no passwords/secrets in client storage or code, no user-ID trust from browser inputs, auth separate from UI state, sanitized text, no sensitive console logs.
- Built in stages preserving prior working code; typecheck and production build currently pass.

## Open questions & assumptions

- Hands-on interactive QA pass still pending; deeper consistency audit of the full checklist (30 items) not yet run.
- Exact backend API contract unknown; service methods are integration placeholders.
- Non-INR currency support is architecturally planned but unexercised.
- Currency selection, theme selection, and notification preferences in Settings are functional UI but their persistence/cross-app effect scope is minimal in demo mode.
- Demo account credentials used for the demo login flow must not be committed as real secrets; treat as placeholder only.