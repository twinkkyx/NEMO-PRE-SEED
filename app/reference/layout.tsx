import Link from "next/link";

export default function ReferenceLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm">
          <Link href="/reference" className="font-semibold text-slate-900">
            Reference data
          </Link>
          <Link href="/reference/ehr" className="text-slate-600 hover:text-slate-900">
            Mock EHR
          </Link>
          <Link href="/reference/policies" className="text-slate-600 hover:text-slate-900">
            Policy databank
          </Link>
          <Link href="/reference/mock-data" className="text-slate-600 hover:text-slate-900">
            Mock data studio
          </Link>
          <Link href="/login" className="ml-auto font-medium text-violet-700 hover:text-violet-900">
            NeMo sign-in →
          </Link>
        </nav>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-8">{children}</div>
    </div>
  );
}
