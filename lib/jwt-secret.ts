const DEMO_FALLBACK_SECRET = "dev-only-secret-min-32-chars!!!!!!!!";

let warnedInsecureSession: boolean = false;

/** Shared signing key for session JWT (Edge + Node). */
export function getJwtSecretBytes(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return new TextEncoder().encode(s);
  if (process.env.NODE_ENV === "development") {
    return new TextEncoder().encode(DEMO_FALLBACK_SECRET);
  }
  // Production without SESSION_SECRET would crash every auth path; keep the demo usable with a fixed key and a loud warning.
  if (!warnedInsecureSession) {
    warnedInsecureSession = true;
    console.warn(
      "[NeMo] SESSION_SECRET is missing or shorter than 32 characters. Using a built-in demo signing key so the app can run. Set SESSION_SECRET (32+ chars) before any real deployment.",
    );
  }
  return new TextEncoder().encode(DEMO_FALLBACK_SECRET);
}
