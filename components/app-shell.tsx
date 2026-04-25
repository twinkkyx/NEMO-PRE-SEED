"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MockPersistBootstrap } from "@/components/mock-persist-bootstrap";
import type { SessionUser } from "@/lib/types";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "New PA Request", href: "/new-request" },
  { label: "Active Cases", href: "/active-cases" },
  { label: "Completed", href: "/completed" },
  { label: "Insights", href: "/insights" },
];

function IconButton({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900"
    >
      {children}
    </button>
  );
}

export function AppShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-[100dvh] bg-[#f7f9fc] text-slate-900">
      <MockPersistBootstrap />
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-[#0A1628] px-2.5 py-1.5 text-sm font-semibold text-white">NeMo</span>
            <span className="hidden text-xs text-slate-500 sm:inline">AI-native prior authorization assistant</span>
          </div>
          <div className="flex items-center gap-3">
            <p className="hidden text-right sm:block">
              <span className="block text-sm font-semibold text-slate-900">Dr. Meera Nair, DM Neurology</span>
              <span className="block text-xs text-slate-500">{user.hospitalName}</span>
            </p>
            <IconButton label="Notifications">
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="M10 3.5a4 4 0 0 0-4 4v1.6c0 .9-.3 1.7-.8 2.4L4 13h12l-1.2-1.5c-.5-.7-.8-1.5-.8-2.4V7.5a4 4 0 0 0-4-4Z" />
                <path d="M8 15a2 2 0 0 0 4 0" />
              </svg>
            </IconButton>
            <IconButton label="Settings">
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="M10 3.5v2M10 14.5v2M3.5 10h2M14.5 10h2M5.7 5.7l1.4 1.4M12.9 12.9l1.4 1.4M14.3 5.7l-1.4 1.4M7.1 12.9l-1.4 1.4" />
                <circle cx="10" cy="10" r="3" />
              </svg>
            </IconButton>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="h-fit rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block rounded-lg px-3 py-2 text-sm transition ${
                    isActive ? "bg-[#0A1628] text-white" : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main>{children}</main>
      </div>
    </div>
  );
}
