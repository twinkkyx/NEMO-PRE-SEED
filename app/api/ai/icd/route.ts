import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";

function fallbackCodes() {
  return {
    primary: {
      condition: "Symptomatic cholelithiasis",
      code: "K80.20",
      description: "Calculus of gallbladder without cholecystitis, without obstruction",
      confidence: 0.93,
    },
    secondary: [
      { condition: "Type 2 diabetes mellitus", code: "E11.9", description: "Type 2 diabetes mellitus without complications", confidence: 0.9 },
      { condition: "Essential hypertension", code: "I10", description: "Essential (primary) hypertension", confidence: 0.89 },
    ],
    procedure: {
      condition: "Laparoscopic cholecystectomy",
      code: "47562",
      description: "Laparoscopy, surgical; cholecystectomy",
      confidence: 0.95,
    },
    flags: ["Gallbladder surgery with diabetes often gets higher scrutiny for stay length and investigations."],
    alternatives: {
      "K80.20": ["K80.10", "K80.00"],
      "E11.9": ["E11.65", "E11.8"],
      "I10": ["I15.9"],
      "47562": ["47563", "47600"],
    },
    consistency: { ok: true, explanation: "Procedure and diagnosis are clinically aligned." },
  };
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as {
    diagnosis?: string;
    procedure?: string;
    comorbidities?: string[];
  };

  const diagnosis = body.diagnosis ?? "";
  const procedure = body.procedure ?? "";
  const comorbidities = body.comorbidities ?? [];
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ source: "fallback", data: fallbackCodes() });
  }

  const prompt = `Return STRICT JSON only.
Input diagnosis: ${diagnosis}
Input procedure: ${procedure}
Comorbidities: ${comorbidities.join(", ")}

Return object:
{
  "primary":{"condition":"","code":"","description":"","confidence":0},
  "secondary":[{"condition":"","code":"","description":"","confidence":0}],
  "procedure":{"condition":"","code":"","description":"","confidence":0},
  "flags":[""],
  "alternatives":{"<code>":["ALT1","ALT2"]},
  "consistency":{"ok":true,"explanation":""}
}`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-3-5-sonnet-latest",
      max_tokens: 900,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    return NextResponse.json({ source: "fallback", data: fallbackCodes() });
  }

  const raw = (await res.json()) as { content?: Array<{ type: string; text?: string }> };
  const text = raw.content?.find((c) => c.type === "text")?.text ?? "";
  try {
    const parsed = JSON.parse(text);
    return NextResponse.json({ source: "claude", data: parsed });
  } catch {
    return NextResponse.json({ source: "fallback", data: fallbackCodes() });
  }
}
