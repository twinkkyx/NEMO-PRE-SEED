"use client";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      style={{
        minHeight: "100dvh",
        padding: 24,
        fontFamily: "system-ui, sans-serif",
        background: "#f8fafc",
        color: "#0f172a",
      }}
    >
      <h1 style={{ fontSize: 18, fontWeight: 600 }}>Something went wrong</h1>
      <p style={{ marginTop: 12, fontSize: 14, color: "#475569" }}>{error.message || "Unknown error"}</p>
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
  );
}
