import { redirect } from "next/navigation";

/** Simplified demo: single home at /dashboard */
export default function CasesPage() {
  redirect("/dashboard");
}
