import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/constants";

export async function POST(request: Request) {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE_NAME);
  const url = new URL("/login", request.url);
  return NextResponse.redirect(url);
}
