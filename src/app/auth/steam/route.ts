import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { safePath, siteUrl } from "@/lib/site";
import { loginUrl } from "@/lib/steam";

export async function GET(request: NextRequest) {
  const state = randomBytes(16).toString("base64url");
  const response = NextResponse.redirect(loginUrl(`${siteUrl()}/auth/steam/callback?state=${state}`));
  response.cookies.set("steam_login", JSON.stringify({ state, next: safePath(request.nextUrl.searchParams.get("next")) }), {
    httpOnly: true,
    secure: siteUrl().startsWith("https:"),
    sameSite: "lax",
    path: "/auth/steam",
    maxAge: 600,
  });
  return response;
}
