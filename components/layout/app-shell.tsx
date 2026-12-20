
"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bot,
  BookOpen,
  ChevronLeft,
  Coins,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Target,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: Wallet },
  { href: "/import", label: "Import Statement", icon: Upload },
  { href: "/budgets", label: "Budgets", icon: Coins },
  { href: "/goals", label: "Savings Goals", icon: Target },
  { href: "/analytics", label: "Financial Analytics", icon: BarChart3 },
  { href: "/forecasting", label: "Expense Forecasting", icon: LineChart },
  { href: "/assistant", label: "AI Copilot", icon: Bot },
  { href: "/knowledge-hub", label: "Knowledge Hub", icon: BookOpen },
  { href: "/settings", label: "Profile & Settings", icon: Settings },
];

export function FinPilotLogo({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <Link
      href="/dashboard"
      className="flex items-center gap-2.5"
      aria-label="FINPILOT AI home"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#41414D] bg-[#292932] text-[#A9B9D9]">
        <ShieldCheck className="h-[18px] w-[18px]" />
      </span>

      {!compact && (
        <span className="text-[17px] font-bold tracking-tight text-[#E7E7EC]">
          FINPILOT
          <span className="ml-1 text-[10px] font-semibold tracking-wider text-[#8D9CB9]">
            AI
          </span>
        </span>
      )}
    </Link>
  );
}

function SidebarNav({
  onNavigate,
  collapsed = false,
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main navigation"
      className="flex-1 space-y-1 overflow-y-auto px-3"
    >
      {NAV.map(({ href, label, icon: Icon }) => {
        const active =
          pathname === href || pathname.startsWith(href + "/");

        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            title={collapsed ? label : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-md px-3 py-[10px] text-[13px] font-medium transition-colors duration-150",
              collapsed && "justify-center px-2",
              active
                ? "bg-[#303039] text-[#F1F1F5]"
                : "text-[#A1A1AC] hover:bg-[#25252C] hover:text-[#E8E8ED]"
            )}
          >
            <Icon
              className={cn(
                "h-[17px] w-[17px] shrink-0",
                active
                  ? "text-[#A9BCE0]"
                  : "text-[#858590] group-hover:text-[#B7C5E0]"
              )}
              aria-hidden
            />

            {!collapsed && <span>{label}</span>}

            {!collapsed && active && (
              <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#8EA9D8]" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function GlobalSearch() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (e: React.FormEvent) => {
    e.preventDefault();

    const query = q.trim();

    router.push(
      query
        ? `/transactions?q=${encodeURIComponent(query)}`
        : "/transactions"
    );

    setOpen(false);
    setQ("");
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="hidden h-9 items-center gap-2 rounded-md border border-[#303039] bg-[#202026] px-3 text-[12px] text-[#A0A0AA] transition-colors hover:border-[#4B5364] hover:text-white md:flex"
        aria-label="Search transactions"
      >
        <Search className="h-4 w-4" />
        <span>Search anything...</span>
        <kbd className="ml-5 rounded border border-[#383841] bg-[#292930] px-1.5 py-0.5 text-[10px] text-[#9696A1]">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 p-4 pt-24 backdrop-blur-sm"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Search transactions"
        >
          <form
            className="w-full max-w-lg rounded-lg border border-[#373741] bg-[#202026] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            onSubmit={go}
          >
            <Input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search transactions by title or notes..."
              aria-label="Search transactions"
              className="h-11 border-[#383841] bg-[#17171C] text-[#E5E5EA] placeholder:text-[#777781] focus-visible:ring-[#7897C8]"
            />

            <p className="mt-3 px-1 text-xs text-[#858590]">
              Press Enter to search your transactions.
            </p>
          </form>
        </div>
      )}
    </>
  );
}

function UserMenu() {
  const { user, signOut } = useStore();
  const router = useRouter();

  const email = user?.email ?? "Signed in";
  const initials = email.slice(0, 2).toUpperCase();

  const handleLogout = async () => {
    try {
      await signOut();
      toast.success("Signed out successfully.");
      router.push("/login");
    } catch {
      toast.error("Unable to sign out. Please try again.");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex items-center gap-2 rounded-md p-1.5 outline-none transition-colors hover:bg-[#292930] focus-visible:ring-2 focus-visible:ring-[#7897C8]"
          aria-label="Open profile menu"
        >
          <Avatar className="h-8 w-8 border border-[#41414B]">
            <AvatarFallback className="bg-[#303642] text-xs font-semibold text-[#C4D2E9]">
              {initials}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-60 rounded-md border-[#383841] bg-[#202026] p-2 text-[#E5E5EA] shadow-xl"
      >
        <DropdownMenuLabel>
          <p className="truncate text-sm font-semibold text-[#E5E5EA]">
            {email}
          </p>
          <p className="mt-1 text-xs font-normal text-[#92929D]">
            FINPILOT AI account
          </p>
        </DropdownMenuLabel>

        <DropdownMenuSeparator className="bg-[#363640]" />

        <DropdownMenuItem
          onClick={() => router.push("/settings")}
          className="cursor-pointer focus:bg-[#303039] focus:text-white"
        >
          <Settings className="mr-2 h-4 w-4" />
          Profile & Settings
        </DropdownMenuItem>

        <DropdownMenuSeparator className="bg-[#363640]" />

        <DropdownMenuItem
          onClick={handleLogout}
          className="cursor-pointer text-red-400 focus:bg-[#392529] focus:text-red-300"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileNav() {
  const [open, setOpen] = React.useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="text-[#B0B0BA] hover:bg-[#292930] hover:text-white lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>

      <SheetContent
        side="left"
        className="w-72 border-[#303039] bg-[#17171B] p-0 text-[#E5E5EA]"
      >
        <SheetTitle className="sr-only">Navigation</SheetTitle>

        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-between border-b border-[#2D2D35] px-5">
            <FinPilotLogo />

            <Button
              variant="ghost"
              size="icon"
              className="text-[#A0A0AA] hover:bg-[#292930] hover:text-white"
              onClick={() => setOpen(false)}
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex min-h-0 flex-1 flex-col pt-5">
            <p className="mb-3 px-6 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#777781]">
              Workspace
            </p>

            <SidebarNav onNavigate={() => setOpen(false)} />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

const PAGE_TITLES: Record<string, string> = Object.fromEntries(
  NAV.map((n) => [n.href, n.label])
);

export function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const isPublicPage = [
    "/",
    "/login",
    "/register",
    "/reset-password",
  ].includes(pathname);

  const [collapsed, setCollapsed] = React.useState(false);

  const { user, loading, authError } = useStore();

  React.useEffect(() => {
    if (!loading && !user && !isPublicPage) {
      router.replace("/login");
    }
  }, [loading, user, isPublicPage, router]);

  if (isPublicPage) {
    return <>{children}</>;
  }

  if (authError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#111114] px-4">
        <div
          className="w-full max-w-md rounded-lg border border-[#35353E] bg-[#1D1D22] p-8 text-center"
          role="alert"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-red-900/50 bg-red-950/30 text-red-400">
            <ShieldCheck className="h-6 w-6" />
          </div>

          <p className="mt-4 text-lg font-semibold text-[#E8E8ED]">
            Could not connect
          </p>

          <p className="mt-2 text-sm text-[#9696A0]">
            {authError}
          </p>

          <Button
            className="mt-5 bg-[#526D98] text-white hover:bg-[#637FAE]"
            onClick={() => window.location.reload()}
          >
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#111114]">
        <div
          className="flex flex-col items-center gap-3"
          role="status"
          aria-live="polite"
        >
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#34343D] border-t-[#829BC5]" />

          <p className="text-sm text-[#9999A3]">
            Preparing your workspace...
          </p>
        </div>
      </div>
    );
  }

  const title = PAGE_TITLES[pathname] ?? "Dashboard";

  return (
    <div className="flex min-h-screen bg-[#111114] text-[#E4E4E9]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-[#29292F] bg-[#17171B] transition-all duration-200 lg:flex",
          collapsed ? "w-[76px]" : "w-[220px]"
        )}
      >
        <div
          className={cn(
            "flex h-[64px] items-center border-b border-[#29292F] px-5",
            collapsed ? "justify-center px-2" : "justify-between"
          )}
        >
          {!collapsed ? (
            <FinPilotLogo />
          ) : (
            <FinPilotLogo compact />
          )}
        </div>

        <div className="flex min-h-0 flex-1 flex-col pt-5">
          {!collapsed && (
            <p className="mb-3 px-6 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#73737E]">
              Workspace
            </p>
          )}

          <SidebarNav collapsed={collapsed} />
        </div>

        <div className="border-t border-[#29292F] p-3">
          {!collapsed && (
            <div className="rounded-md border border-[#303039] bg-[#202026] p-3">
              <p className="text-xs font-semibold text-[#D5D5DC]">
                FINPILOT AI
              </p>

              <p className="mt-1 text-[11px] leading-relaxed text-[#898994]">
                Your personal financial management workspace.
              </p>
            </div>
          )}

          <button
            onClick={() => setCollapsed((c) => !c)}
            className={cn(
              "mt-2 flex w-full items-center rounded-md py-2 text-[#858590] transition-colors hover:bg-[#25252C] hover:text-white",
              collapsed ? "justify-center" : "justify-end px-3"
            )}
            aria-label={
              collapsed ? "Expand sidebar" : "Collapse sidebar"
            }
          >
            <ChevronLeft
              className={cn(
                "h-4 w-4 transition-transform",
                collapsed && "rotate-180"
              )}
            />
          </button>
        </div>
      </aside>

      {/* Main Application */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <div className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-[#29292F] bg-[#17171B] px-3 lg:hidden">
          <MobileNav />

          <h2 className="truncate text-sm font-semibold text-[#E4E4E9]">
            {title}
          </h2>

          <div className="ml-auto">
            <UserMenu />
          </div>
        </div>

        {/* Desktop Header */}
        <header className="sticky top-0 z-30 hidden h-[64px] items-center gap-4 border-b border-[#29292F] bg-[#17171B] px-6 lg:flex">
          <h2 className="truncate text-sm font-semibold text-[#DADAE1]">
            {title}
          </h2>

          <div className="ml-auto flex items-center gap-4">
            <GlobalSearch />

            <div className="h-6 w-px bg-[#35353D]" />

            <UserMenu />
          </div>
        </header>

        {/* Page Content */}
        <main className="min-w-0 flex-1 bg-[#111114] px-4 py-5 sm:px-6 lg:px-7 lg:py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
