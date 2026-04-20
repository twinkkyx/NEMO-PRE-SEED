import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";

function fallbackLetter(payload: Record<string, unknown>) {
  const p = payload as { patientName?: string; policyNumber?: string; diagnosis?: string; procedure?: string };
  return `To,
The Medical Officer,
Insurance Department

Re: Request for pre-authorization
Patient: ${p.patientName ?? "Patient"}
Policy Number: ${p.policyNumber ?? "Pending"}

This patient presents with ${p.diagnosis ?? "symptomatic gallstone disease"} and is planned for ${p.procedure ?? "laparoscopic cholecystectomy"}.
Clinical symptoms are persistent despite conservative treatment. Investigations support definitive surgical management.
Given recurrence of pain and impact on daily function, inpatient admission and surgery are medically necessary.

Expected length of stay: 2-3 days.
Comorbidities are declared and managed in peri-operative plan.

Kindly approve pre-authorization as per policy terms.

Regards,
Treating Consultant`;
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const payload = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ source: "fallback", letter: fallbackLetter(payload) });
  }

  const prompt = `Write a formal physician justification letter for insurer pre-authorization.
Use these details:
${JSON.stringify(payload, null, 2)}

Requirements:
- formal clinical tone
- include patient details and policy number
- cite current investigations and lab results that establish or corroborate the diagnosis (not only a generic “reason for PA”)
- include why lower-intensity / conservative / outpatient care failed or was inadequate before requesting admission or procedure
- include expected LOS
- include treating consultant signature block
Return plain text only.`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-3-5-sonnet-latest",
      max_tokens: 1300,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) return NextResponse.json({ source: "fallback", letter: fallbackLetter(payload) });
  const raw = (await res.json()) as { content?: Array<{ type: string; text?: string }> };
  const text = raw.content?.find((c) => c.type === "text")?.text?.trim();
  return NextResponse.json({ source: "claude", letter: text || fallbackLetter(payload) });
}
