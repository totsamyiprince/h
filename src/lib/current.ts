import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { sessionPlayer } from "./session.ts";

export const SESSION_COOKIE = "session";

export const getCurrent = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? sessionPlayer(token) : null;
});

export async function requireCurrent(returnPath: string) {
  return (await getCurrent()) ?? redirect(`/auth/steam?next=${encodeURIComponent(returnPath)}`);
}
