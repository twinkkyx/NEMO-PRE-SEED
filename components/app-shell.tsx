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
    <div className="flex min-h-[100dvh] flex-col bg-slate-50">
      <MockPersistBootstrap />
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/dashboard" className="text-sm font-semibold tracking-tight text-slate-900">
              NeMo
              <span className="ml-2 font-normal text-slate-500">TPA — prior auth (demo)</span>
            </Link>
            <Link
              href="/reference"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-violet-700 hover:text-violet-900"
            >
              Reference data (EHR & policies)
            </Link>
          </div>
          <div className="flex items-center gap-3 text-right">
            <div className="hidden text-sm sm:block">
              <p className="font-medium text-slate-900">{user.name}</p>
              <p className="text-xs text-slate-500">
                {user.email === "tpa@nemo.demo" ? "TPA desk" : user.role} · {user.hospitalName}
              </p>
            </div>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
