import Link from "next/link";
import { MockPersistBootstrap } from "@/components/mock-persist-bootstrap";
import type { SessionUser } from "@/lib/types";

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <MockPersistBootstrap />
      <header className="relative sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 shadow-sm shadow-slate-200/30 backdrop-blur-md">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-violet-400/35 to-transparent"
          aria-hidden
        />
        <div className="relative mx-auto flex h-[3.25rem] max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <Link
              href="/dashboard"
              className="group flex items-baseline gap-2 text-sm font-semibold tracking-tight text-slate-900"
            >
              <span className="bg-gradient-to-r from-violet-700 via-violet-600 to-indigo-600 bg-clip-text text-transparent">
                NeMo
              </span>
              <span className="hidden font-normal text-slate-500 sm:inline">
                {user.role === "doctor"
                  ? "Treating physician — justification review (demo)"
                  : user.role === "patient"
                    ? "Patient coverage advisor (demo)"
                    : "Hospital forwarding desk — PA routing (demo)"}
              </span>
            </Link>
            <Link
              href="/reference"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-violet-200/80 bg-violet-50/80 px-3 py-1 text-xs font-medium text-violet-800 transition-colors hover:border-violet-300 hover:bg-violet-100/90"
            >
              Reference · EHR & policies
            </Link>
          </div>
          <div className="flex items-center gap-3 text-right">
            <div className="hidden text-sm sm:block">
              <p className="font-medium text-slate-900">{user.name}</p>
              <p className="text-xs text-slate-500">
                {user.email === "tpa@nemo.demo"
                  ? "Forwarding desk"
                  : user.role === "patient"
                    ? "Patient"
                    : user.role}{" "}
                · {user.hospitalName}
              </p>
            </div>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
