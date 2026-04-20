"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";

const DEMO_PASSWORD = "demo";
const TPA_EMAIL = "tpa@nemo.demo";
const PHYSICIAN_EMAIL = "doctor@nemo.demo";
const PATIENT_EMAIL = "patient@nemo.demo";

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState(TPA_EMAIL);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fillTpaDemo = useCallback(() => {
    setEmail(TPA_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError(null);
  }, []);

  const fillPhysicianDemo = useCallback(() => {
    setEmail(PHYSICIAN_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError(null);
  }, []);

  const fillPatientDemo = useCallback(() => {
    setEmail(PATIENT_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError(null);
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: unknown };
        setError(typeof data.error === "string" ? data.error : "Sign-in failed");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-x-hidden lg:flex-row">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(148, 163, 184, 0.09) 1px, transparent 1px),
            linear-gradient(90deg, rgba(148, 163, 184, 0.09) 1px, transparent 1px)
          `,
          backgroundSize: "48px 48px",
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -left-32 top-20 h-72 w-72 rounded-full bg-violet-400/25 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute bottom-10 right-10 h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl"
        aria-hidden
      />

      <section className="relative flex flex-1 flex-col justify-between px-6 py-10 sm:px-10 lg:max-w-xl lg:px-12 lg:py-14 xl:max-w-2xl">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-violet-700/90">NeMo prototype</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            <span className="bg-gradient-to-r from-violet-700 via-violet-600 to-indigo-600 bg-clip-text text-transparent">
              Two-way prior auth support
            </span>{" "}
            for doctors and patients
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600">
            NeMo now supports both sides of the denial problem: treating doctors get automated draft justification, and patients
            can preview likely policy coverage before discharge. Hospital TPA teams use NeMo as a forwarding desk, not as clinical
            decision-makers.
          </p>
          <ul className="mt-8 max-w-md space-y-3 text-sm text-slate-700">
            <li className="flex gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
                <CheckIcon className="h-3.5 w-3.5" />
              </span>
              <span>
                <strong className="font-semibold text-slate-900">Doctor-first justification</strong> — generate and review
                diagnosis-specific clinical narratives from chart evidence.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                <CheckIcon className="h-3.5 w-3.5" />
              </span>
              <span>
                <strong className="font-semibold text-slate-900">Patient coverage advisor</strong> — policy terms and benefits are
                translated into plain-language coverage outlook and risk flags.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-800">
                <CheckIcon className="h-3.5 w-3.5" />
              </span>
              <span>
                <strong className="font-semibold text-slate-900">Forwarding desk workflow</strong> — hospital TPA compiles and
                routes packets to insurer TPAs after physician sign-off.
              </span>
            </li>
          </ul>
        </div>
        <div className="mt-10 hidden text-xs text-slate-500 lg:block">
          <p>
            No production PHI — demo data only.{" "}
            <Link
              href="/reference"
              className="font-semibold text-violet-700 underline decoration-violet-300 underline-offset-2 hover:text-indigo-700"
            >
              Browse reference material
            </Link>
          </p>
        </div>
      </section>

      <section className="relative flex flex-1 items-center justify-center px-4 py-10 sm:px-8 lg:py-14">
        <div className="relative w-full max-w-[420px]">
          <div className="absolute -inset-px rounded-3xl bg-gradient-to-br from-violet-400/40 via-indigo-400/25 to-sky-400/20 opacity-80 blur-sm" aria-hidden />
          <div className="relative overflow-hidden rounded-3xl border border-white/60 bg-white/80 shadow-2xl shadow-violet-500/10 ring-1 ring-slate-200/80 backdrop-blur-xl">
            <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-violet-200/30 blur-2xl" aria-hidden />
            <div className="relative px-6 py-8 sm:px-8 sm:py-9">
              <h2 className="text-center text-lg font-semibold text-slate-900">Sign in to NeMo demo</h2>
              <p className="mt-1 text-center text-xs text-slate-600">
                Demo password for every account is <span className="font-mono font-medium">{DEMO_PASSWORD}</span>.
              </p>

              <div className="mt-5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={fillTpaDemo}
                  className="w-full rounded-xl border border-violet-300/80 bg-gradient-to-br from-violet-50 to-indigo-50/80 px-3 py-3 text-left text-xs shadow-sm ring-1 ring-violet-200/50 transition hover:border-violet-400 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  <span className="block font-semibold text-slate-900">Use demo TPA credentials</span>
                  <span className="mt-0.5 block font-mono text-[11px] text-violet-900">{TPA_EMAIL}</span>
                </button>
              </div>
              <div className="mt-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={fillPatientDemo}
                  className="w-full rounded-xl border border-cyan-300/80 bg-gradient-to-br from-cyan-50 to-blue-50/80 px-3 py-3 text-left text-xs shadow-sm ring-1 ring-cyan-200/50 transition hover:border-cyan-400 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  <span className="block font-semibold text-slate-900">Use demo patient credentials</span>
                  <span className="mt-0.5 block font-mono text-[11px] text-cyan-900">{PATIENT_EMAIL}</span>
                </button>
              </div>

              <form className="mt-6 space-y-4" onSubmit={onSubmit}>
                <div>
                  <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700">
                    Work email
                  </label>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    aria-invalid={error ? true : undefined}
                    className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 shadow-inner shadow-slate-200/20 outline-none ring-violet-400/40 transition placeholder:text-slate-400 focus:border-violet-300 focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60"
                    placeholder="you@hospital.org"
                  />
                </div>
                <div>
                  <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700">
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={loading}
                      aria-invalid={error ? true : undefined}
                      className="w-full rounded-xl border border-slate-200/90 bg-white/90 py-2.5 pl-3.5 pr-12 text-sm text-slate-900 shadow-inner shadow-slate-200/20 outline-none ring-violet-400/40 transition focus:border-violet-300 focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60"
                      placeholder="••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      disabled={loading}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-[11px] font-semibold text-violet-700 hover:bg-violet-50 disabled:pointer-events-none disabled:opacity-50"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                {error ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200/90 bg-rose-50/90 px-3 py-2 text-sm text-rose-900"
                  >
                    {error}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={loading}
                  className="relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {loading ? (
                    <>
                      <span
                        className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                        aria-hidden
                      />
                      Signing in…
                    </>
                  ) : (
                    "Enter NeMo"
                  )}
                </button>
              </form>

              <p className="mt-5 text-center text-[11px] leading-relaxed text-slate-600">
                <button
                  type="button"
                  disabled={loading}
                  onClick={fillPhysicianDemo}
                  className="font-semibold text-violet-700 underline decoration-violet-300 underline-offset-2 hover:text-indigo-700 disabled:opacity-50"
                >
                  Treating physician sign-in (demo)
                </button>
                <span className="mx-1 text-slate-400">·</span>
                fills <span className="font-mono text-slate-700">{PHYSICIAN_EMAIL}</span> — inbox shows physician sign-off
                requests from the forwarding desk.
              </p>
              <p className="mt-3 text-center text-[11px] text-slate-500">
                <Link
                  href="/reference"
                  className="font-semibold text-violet-700 underline decoration-violet-300 underline-offset-2 hover:text-indigo-700"
                >
                  Mock EHR & insurer databank
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
