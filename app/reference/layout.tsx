import Link from "next/link";

const navLink =
  "rounded-full px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-white/80 hover:text-slate-900 hover:shadow-sm";

export default function ReferenceLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 shadow-sm shadow-slate-200/25 backdrop-blur-md">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-violet-400/35 to-transparent" aria-hidden />
        <nav className="relative mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3 sm:gap-3 sm:px-6">
          <Link
            href="/reference"
            className="bg-gradient-to-r from-violet-700 to-indigo-600 bg-clip-text text-sm font-bold tracking-tight text-transparent"
          >
            Reference
          </Link>
          <span className="hidden text-slate-300 sm:inline" aria-hidden>
            /
          </span>
          <Link href="/reference/ehr" className={navLink}>
            Mock EHR
          </Link>
          <Link href="/reference/policies" className={navLink}>
            Policy databank
          </Link>
          <Link href="/reference/mock-data" className={navLink}>
            Mock data studio
          </Link>
          <Link
            href="/login"
            className="ml-auto inline-flex items-center rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-md shadow-violet-500/20 transition hover:from-violet-500 hover:to-indigo-500"
          >
            NeMo sign-in →
          </Link>
        </nav>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</div>
    </div>
  );
}
