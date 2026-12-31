import { createHash, randomBytes } from "node:crypto";
import { sql } from "./db.ts";
import type { Actor, Player } from "./players.ts";

export const SESSION_DAYS = 30;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(steamId: string) {
  const token = randomBytes(32).toString("base64url");
  await sql`delete from sessions where expires_at < now()`;
  await sql`insert into sessions values (${hash(token)}, ${steamId}, now() + ${SESSION_DAYS}::int * interval '1 day')`;
  return token;
}

export async function sessionPlayer(token: string): Promise<(Player & Actor) | null> {
  const [player] = await sql<Player[]>`
    select p.* from sessions s join players p using (steam_id)
    where s.token_hash = ${hash(token)} and s.expires_at > now()`;
  if (!player) return null;
  const isOwner = player.steam_id === process.env.OWNER_STEAM_ID;
  return { ...player, is_owner: isOwner, is_admin: isOwner || player.is_admin };
}

export async function deleteSession(token: string) {
  await sql`delete from sessions where token_hash = ${hash(token)}`;
}
