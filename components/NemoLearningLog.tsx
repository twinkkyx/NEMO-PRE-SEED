interface LearningLogItem {
  date: string;
  note: string;
}

export function NemoLearningLog({ items }: { items: LearningLogItem[] }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-900">NeMo Learning Log</h3>
      <p className="mt-1 text-xs text-slate-500">
        Every outcome updates NeMo templates and insurer-specific checks for similar future submissions.
      </p>
      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li key={`${item.date}-${item.note}`} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-800">{item.date}</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">{item.note}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
