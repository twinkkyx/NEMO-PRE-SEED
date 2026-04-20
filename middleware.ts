import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { getJwtSecretBytes } from "@/lib/jwt-secret";
import { SESSION_COOKIE_NAME } from "@/lib/constants";

export async function middleware(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  try {
    await jwtVerify(token, getJwtSecretBytes());
  } catch {
    const res = NextResponse.redirect(new URL("/login", req.url));
    res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/coverage",
    "/coverage/:path*",
    "/cases",
    "/cases/:path*",
    "/analytics",
    "/analytics/:path*",
    "/reference",
    "/reference/:path*",
    "/api/mock/:path*",
    "/api/nemo/:path*",
  ],
};
