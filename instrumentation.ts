export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensurePersistedMockDataHydrated } = await import("@/lib/mock-data-persisted-bootstrap");
    ensurePersistedMockDataHydrated();
  }
}
