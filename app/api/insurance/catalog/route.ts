import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { MOCK_PRODUCT_LINES, productsForInsurer } from "@/lib/insurance-engine/catalog";
import { coerceInsurerKey } from "@/lib/insurance-engine/coerce-insurer";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const insurer = new URL(request.url).searchParams.get("insurer");
  if (insurer) {
    const key = coerceInsurerKey(insurer);
    return NextResponse.json({ insurer: key, products: productsForInsurer(key) });
  }
  return NextResponse.json({ products: MOCK_PRODUCT_LINES });
}
