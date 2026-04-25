import type { SimulatedRiskFlag } from "@/data/simulated-outputs";

interface RiskFlagCardProps {
  flag: SimulatedRiskFlag;
  resolved: boolean;
  onResolve: () => void;
  onDismiss?: () => void;
}

function severityStyles(severity: SimulatedRiskFlag["severity"]) {
  if (severity === "high") {
    return {
      badge: "bg-rose-100 text-rose-900",
      border: "border-rose-200",
      icon: "text-rose-700",
      label: "High Risk",
      symbol: "[HIGH]",
    };
  }
  return {
    badge: "bg-amber-100 text-amber-900",
    border: "border-amber-200",
    icon: "text-amber-700",
    label: "Medium Risk",
    symbol: "[MEDIUM]",
  };
}

export function RiskFlagCard({ flag, resolved, onResolve, onDismiss }: RiskFlagCardProps) {
  const styles = severityStyles(flag.severity);

  return (
    <article className={`rounded-xl border ${styles.border} bg-white p-4 shadow-sm`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`inline-flex rounded-full px-2 py-1 text-[11px] font-semibold ${styles.badge}`}>
            {styles.label} {styles.symbol}
          </p>
          <h4 className="mt-2 text-sm font-semibold text-slate-900">{flag.title}</h4>
        </div>
        {resolved ? (
          <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-900">Resolved</span>
        ) : null}
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-700">{flag.description}</p>
      <p className="mt-2 text-xs leading-relaxed text-slate-700">{flag.impact}</p>

      {flag.suggestedAddition ? (
        <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-800">Suggested addition</p>
          <p className="mt-1 text-xs leading-relaxed text-blue-900">{flag.suggestedAddition}</p>
        </div>
      ) : null}

      {flag.actionRequired ? (
        <p className={`mt-3 text-xs font-semibold ${styles.icon}`}>Action required: {flag.actionRequired}</p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onResolve}
          className="rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-600"
        >
          {flag.suggestedAddition ? "Add to Document" : "Edit Document"}
        </button>
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Dismiss
          </button>
        ) : null}
      </div>
    </article>
  );
}
