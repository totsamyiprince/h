import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/current";
import { UserError } from "@/lib/db";
import { upsertPlayer } from "@/lib/players";
import { createSession, SESSION_DAYS } from "@/lib/session";
import { safePath, siteUrl } from "@/lib/site";
import { fetchSteamPlayer, verifyLogin } from "@/lib/steam";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  let response: NextResponse;
  try {
    const login = JSON.parse(request.cookies.get("steam_login")?.value ?? "{}");
    // Вход должен закончиться в том же браузере, где начался.
    if (!login.state || login.state !== params.get("state")) throw new UserError("Чужой или устаревший вход.");
    const steamId = await verifyLogin(params, `${siteUrl()}/auth/steam/callback?state=${login.state}`);
    await upsertPlayer(await fetchSteamPlayer(steamId));
    response = NextResponse.redirect(new URL(safePath(login.next), siteUrl()));
    response.cookies.set(SESSION_COOKIE, await createSession(steamId), {
      httpOnly: true,
      secure: siteUrl().startsWith("https:"),
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DAYS * 86_400,
    });
  } catch (error) {
    if (!(error instanceof UserError)) console.error(error);
    response = NextResponse.redirect(new URL("/?login=failed", siteUrl()));
  }
  response.cookies.set("steam_login", "", { path: "/auth/steam", maxAge: 0 });
  return response;
}
