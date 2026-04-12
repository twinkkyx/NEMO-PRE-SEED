/** Shown while server components under (app) resolve — avoids a long blank screen. */
export default function AppLoading() {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-slate-50 px-4 text-slate-700">
      <p className="text-sm font-medium text-slate-900">Loading NeMo…</p>
      <p className="max-w-sm text-center text-xs text-slate-600">
        If this stays more than a few seconds, refresh the page or check the browser console (Cmd + Option + J in Chrome) for
        errors.
      </p>
    </div>
  );
}
