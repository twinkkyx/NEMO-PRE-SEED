"use client";

/** Catches errors in the root layout — must include html/body; keep styles inline (no Tailwind). */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100dvh", fontFamily: "system-ui, sans-serif", background: "#f8fafc", color: "#0f172a" }}>
        <div style={{ padding: 24, maxWidth: 480 }}>
          <h1 style={{ fontSize: 20, fontWeight: 600 }}>NeMo could not start this view</h1>
          <p style={{ marginTop: 12, fontSize: 14, lineHeight: 1.5, color: "#334155" }}>
            {error.message || "An unexpected error occurred."}
          </p>
          <p style={{ marginTop: 16, fontSize: 13, color: "#64748b" }}>
            Try disabling browser extensions that block scripts, use another browser, or run{" "}
            <code style={{ background: "#e2e8f0", padding: "2px 6px", borderRadius: 4 }}>npm run dev</code> again from your project
            folder.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              marginTop: 20,
              padding: "10px 16px",
              fontSize: 14,
              fontWeight: 500,
              color: "#fff",
              background: "#6d28d9",
              border: "none",
              borderRadius: 6,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
