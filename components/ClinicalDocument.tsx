"use client";

import { useEffect, useState } from "react";

interface ClinicalDocumentProps {
  initialText: string;
  title?: string;
  onChange?: (value: string) => void;
}

export function ClinicalDocument({
  initialText,
  title = "PRIOR AUTHORIZATION REQUEST - CLINICAL JUSTIFICATION",
  onChange,
}: ClinicalDocumentProps) {
  const [docText, setDocText] = useState(initialText);

  useEffect(() => {
    setDocText(initialText);
  }, [initialText]);

  function handleChange(value: string) {
    setDocText(value);
    onChange?.(value);
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-5 py-3">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">Generated Clinical Justification</p>
      </div>
      <div className="space-y-4 px-6 py-6">
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">NeMo Clinical Letterhead</p>
          <h3 className="mt-1 text-base font-semibold text-slate-900">{title}</h3>
          <p className="mt-1 text-xs text-slate-500">
            Treating neurologist draft. This content is editable before submission.
          </p>
        </div>

        <textarea
          aria-label="Clinical justification document"
          value={docText}
          onChange={(event) => handleChange(event.target.value)}
          className="min-h-[640px] w-full resize-y rounded-lg border border-slate-300 bg-white px-5 py-4 text-[15px] leading-7 text-slate-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-200"
          style={{ fontFamily: "Georgia, Cambria, 'Times New Roman', serif" }}
        />
      </div>
    </section>
  );
}
