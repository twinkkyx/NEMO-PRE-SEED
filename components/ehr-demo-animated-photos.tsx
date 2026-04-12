"use client";

/**
 * Fictional SVG “patient figure” placeholders for the mock EHR — CSS motion only (no real PHI or photographs).
 */

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Chart sex / free text → which stylized silhouette to show. */
function figurePresentation(sex: string | undefined, seed: string): "woman" | "man" {
  const s = (sex ?? "").trim().toLowerCase();
  if (/\bfemale\b|\bwoman\b|\bgirl\b|^\s*f\s*$|\bf\b/.test(s)) return "woman";
  if (/\bmale\b|\bman\b|\bboy\b|^\s*m\s*$|\bm\b/.test(s)) return "man";
  return hashStr(seed) % 2 === 0 ? "woman" : "man";
}

function AnimatedPatientFigure({ presentation }: { presentation: "woman" | "man" }) {
  if (presentation === "woman") {
    return (
      <g className="ehr-demo-figure-bob" fill="currentColor">
        {/* Hair volume (behind / around face) */}
        <path
          opacity={0.55}
          d="M 30 34 C 28 22, 42 14, 50 14 C 58 14, 72 22, 70 34 C 73 42, 72 54, 68 60 C 52 52, 48 52, 32 60 C 28 54, 27 42, 30 34 Z"
        />
        <path opacity={0.45} d="M 38 22 Q 50 10 62 22 Q 64 28 62 34 L 38 34 Q 36 28 38 22" />
        {/* Face */}
        <ellipse cx="50" cy="42" rx="14.5" ry="16.5" opacity={0.4} />
        {/* Neck */}
        <path d="M 44 56 L 44 66 L 56 66 L 56 56 Z" opacity={0.38} />
        {/* Shoulders / upper torso */}
        <path
          opacity={0.36}
          d="M 22 92 Q 50 66, 78 92 L 76 100 L 24 100 Z"
        />
      </g>
    );
  }

  return (
    <g className="ehr-demo-figure-bob" fill="currentColor">
      {/* Short hair / side */}
      <path
        opacity={0.58}
        d="M 35 30 C 34 20, 44 14, 50 14 C 56 14, 66 20, 65 30 C 67 38, 65 48, 62 52 L 38 52 C 35 48, 33 38, 35 30 Z"
      />
      {/* Face */}
      <ellipse cx="50" cy="44" rx="15.5" ry="17.5" opacity={0.4} />
      {/* Neck (slightly wider) */}
      <path d="M 42 58 L 42 68 L 58 68 L 58 58 Z" opacity={0.38} />
      {/* Shoulders — broader block */}
      <path opacity={0.36} d="M 14 94 Q 50 62, 86 94 L 84 100 L 16 100 Z" />
    </g>
  );
}

/** Animated stylized patient figure (MPI headshot slot). Sex from chart picks woman vs man silhouette when unambiguous. */
export function EhrAnimatedPortrait({
  seed,
  sex,
  className = "h-14 w-14",
}: {
  seed: string;
  /** EHR `sex` field — used only to pick silhouette style */
  sex?: string;
  className?: string;
}) {
  const h = hashStr(seed);
  const hueA = 200 + (h % 55);
  const hueB = 175 + ((h >> 3) % 50);
  const hueC = 215 + ((h >> 5) % 40);
  const presentation = figurePresentation(sex, seed);

  return (
    <div
      className={`ehr-demo-portrait-shell relative shrink-0 overflow-hidden rounded border-2 border-slate-500 shadow-md ${className}`}
      title={`Animated demo figure (${presentation}) — not a real photograph`}
    >
      <div
        className="ehr-demo-portrait-grad absolute inset-[-35%]"
        style={{
          background: `linear-gradient(125deg, hsl(${hueA},42%,18%) 0%, hsl(${hueB},48%,32%) 35%, hsl(${hueC},55%,42%) 55%, hsl(${hueA},38%,24%) 100%)`,
          backgroundSize: "280% 280%",
        }}
      />
      <svg
        className="relative z-[1] h-full w-full text-white/90"
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden
      >
        <AnimatedPatientFigure presentation={presentation} />
      </svg>
      <div className="ehr-demo-scanline-wrap z-[2]">
        <div className="ehr-demo-scanline" />
      </div>
      <span className="absolute bottom-0.5 left-0 right-0 z-[3] text-center text-[6px] font-bold uppercase tracking-[0.1em] text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
        Demo
      </span>
    </div>
  );
}

function modalityFrameClass(modality: string): string {
  const m = modality.toLowerCase();
  if (m.includes("ultrasound")) return "ehr-demo-frame-usg";
  if (m.includes("echocardio")) return "ehr-demo-frame-echo";
  if (m.includes("computed") || m === "ct") return "ehr-demo-frame-ct";
  if (m.includes("magnetic") || m === "mri") return "ehr-demo-frame-mri";
  if (m.includes("special") || m.includes("invasive") || m.includes("angi")) return "ehr-demo-frame-angio";
  return "ehr-demo-frame-generic";
}

const FRAME_LABELS = ["Key image 1", "Key image 2", "Key image 3", "Cine loop (still)"];

/** PACS-style key images under a radiology report (abstract grayscale + motion). */
export function EhrImagingKeyPhotoStrip({ seed, modality }: { seed: string; modality: string }) {
  const base = hashStr(seed);
  return (
    <section className="border-b border-slate-200 bg-slate-900/5 px-3 py-2">
      <h4 className="text-[10px] font-bold uppercase tracking-wide text-slate-700">Key images (PACS preview · demo animation)</h4>
      <p className="mt-0.5 text-[9px] text-slate-500">
        Synthetic grayscale frames with scan-line motion — not from a real modality worklist or DICOM store.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {FRAME_LABELS.map((label, i) => (
          <figure key={label} className="w-[min(31%,104px)] min-w-[72px] flex-1">
            <div
              className={`ehr-demo-imaging-frame relative aspect-[4/3] overflow-hidden rounded border border-slate-500 shadow-sm ${modalityFrameClass(modality)}`}
              style={{ animationDelay: `${(base + i * 77) % 1200}ms` }}
            >
              <div className="ehr-demo-scanline-wrap">
                <div className="ehr-demo-scanline ehr-demo-scanline--slow" style={{ animationDelay: `${i * 0.35}s` }} />
              </div>
              <div className="ehr-demo-frame-shimmer" style={{ animationDelay: `${i * 0.5}s` }} />
            </div>
            <figcaption className="mt-0.5 text-center text-[8px] font-medium text-slate-600">{label}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

/** Overview / record: animated patient figure only (no ID or insurance card art). */
export function EhrMediaGalleryStrip({ patientSeed, sex }: { patientSeed: string; sex?: string }) {
  const presentation = figurePresentation(sex, patientSeed);
  return (
    <section className="rounded border border-slate-300 bg-gradient-to-b from-slate-50 to-white p-3 shadow-sm">
      <h3 className="text-[10px] font-bold uppercase tracking-wide text-slate-700">Patient figure (animated demo)</h3>
      <p className="mt-1 text-[10px] leading-snug text-slate-600">
        Stylized {presentation === "woman" ? "woman" : "man"} silhouette with gentle motion — matches chart sex when
        clear; otherwise alternates by patient id hash. Not a photograph and not for identification.
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-4">
        <figure className="text-center">
          <EhrAnimatedPortrait seed={patientSeed} sex={sex} className="h-[4.25rem] w-[4.25rem]" />
          <figcaption className="mt-1 text-[8px] text-slate-600">MPI patient figure</figcaption>
        </figure>
      </div>
    </section>
  );
}
