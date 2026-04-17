import Link from "next/link";

const cards = [
  {
    href: "/reference/ehr",
    title: "Mock hospital EHR",
    description: "Full charts, labs, imaging summaries, and signed notes for the in-patient catalogue.",
    tag: "Clinical",
  },
  {
    href: "/reference/policies",
    title: "Insurer policy databank",
    description: "Star Health and HDFC Ergo excerpts with threshold rows the PA engine compiles against.",
    tag: "Rules",
  },
  {
    href: "/reference/mock-data",
    title: "Mock data studio",
    description: "Edit EHR patient JSON and policy-bank JSON at runtime (session required; lasts until dev server restart).",
    tag: "Build",
  },
] as const;

export default function ReferenceHomePage() {
  return (
    <div className="space-y-10">
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white/85 p-6 shadow-lg shadow-slate-200/40 ring-1 ring-white/70 backdrop-blur-sm sm:p-8">
        <div
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-violet-300/25 blur-2xl"
          aria-hidden
        />
        <h1 className="relative text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Reference data</h1>
        <p className="relative mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
          Inspect mock hospital charts and insurer stores. The NeMo PA workflow pulls from the same underlying data when you enter
          a valid UHID and run the stream — these pages are for transparency and editing fixtures.
        </p>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <li key={c.href}>
            <Link
              href={c.href}
              className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white/90 p-5 shadow-md shadow-slate-200/35 ring-1 ring-slate-100/80 transition hover:-translate-y-0.5 hover:border-violet-200/80 hover:shadow-xl hover:shadow-violet-500/10"
            >
              <span className="inline-flex w-fit rounded-full bg-violet-100/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-800">
                {c.tag}
              </span>
              <span className="mt-3 text-base font-semibold text-slate-900 group-hover:text-violet-900">{c.title}</span>
              <span className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{c.description}</span>
              <span className="mt-4 text-xs font-semibold text-violet-700 group-hover:text-indigo-700">
                Open →
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="rounded-2xl border border-dashed border-slate-300/80 bg-slate-50/50 px-5 py-4 text-sm text-slate-600">
        <Link href="/login" className="font-semibold text-violet-700 underline decoration-violet-300 underline-offset-2 hover:text-indigo-700">
          Sign in to NeMo
        </Link>{" "}
        for the full TPA prior-authorisation demo.
      </div>
    </div>
  );
}
