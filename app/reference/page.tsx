import Link from "next/link";

export default function ReferenceHomePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Reference data (prototype)</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
          Use these pages to inspect the mock hospital charts and insurer policy stores. The NeMo PA workflow does not embed them;
          extraction and threshold compilation still use the same underlying data when you enter a valid UHID and run the stream.
        </p>
      </div>
      <ul className="space-y-3 text-sm">
        <li>
          <Link href="/reference/ehr" className="font-medium text-violet-700 underline underline-offset-2">
            Mock hospital EHR
          </Link>
          <span className="text-slate-600"> — full charts, labs, reports, notes (~20 in-patients).</span>
        </li>
        <li>
          <Link href="/reference/policies" className="font-medium text-violet-700 underline underline-offset-2">
            Insurer policy databank
          </Link>
          <span className="text-slate-600"> — Star Health and HDFC Ergo excerpts and threshold tables.</span>
        </li>
        <li>
          <Link href="/reference/mock-data" className="font-medium text-violet-700 underline underline-offset-2">
            Mock data studio
          </Link>
          <span className="text-slate-600">
            {" "}
            — edit EHR patient JSON and insurer policy-bank JSON at runtime (session required; overrides last until the dev
            server restarts).
          </span>
        </li>
        <li>
          <Link href="/login" className="text-slate-600 underline underline-offset-2">
            Sign in to NeMo
          </Link>
          <span className="text-slate-600"> — TPA prior-auth demo.</span>
        </li>
      </ul>
    </div>
  );
}
