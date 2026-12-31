import { countries } from "./countries.ts";
import { sql, UserError } from "./db.ts";
import { replaceImage } from "./images.ts";

export type Actor = { steam_id: string; is_admin: boolean; is_owner: boolean };

export type Player = {
  steam_id: string;
  nickname: string;
  avatar_url: string | null;
  name: string | null;
  country: string | null;
  hltv_url: string | null;
  photo_id: string | null;
  is_admin: boolean;
  created_at: Date;
};

export async function upsertPlayer(player: { steamId: string; nickname: string; avatarUrl: string }) {
  await sql`
    insert into players (steam_id, nickname, avatar_url)
    values (${player.steamId}, ${player.nickname}, ${player.avatarUrl})
    on conflict (steam_id) do update set nickname = excluded.nickname, avatar_url = excluded.avatar_url`;
}

export async function getPlayer(steamId: string): Promise<Player | null> {
  const [player] = await sql<Player[]>`select * from players where steam_id = ${steamId}`;
  return player ?? null;
}

// shortcut: показывает первые 100, добавить страницы, когда игроков станет больше
export async function listPlayers(search = "", limit = 100): Promise<Player[]> {
  return sql<Player[]>`
    select * from players
    where position(lower(${search}::text) in lower(nickname || ' ' || coalesce(name, '') || ' ' || steam_id)) > 0
    order by created_at desc limit ${limit}::int`;
}

export async function updateProfile(actor: Actor, input: { name: string; country: string; hltvUrl: string }) {
  const name = input.name.trim();
  const country = input.country;
  const hltvUrl = input.hltvUrl.trim();
  if (name.length > 60) throw new UserError("Имя длиннее 60 символов.");
  if (country && !countries.has(country)) throw new UserError("Выберите страну из списка.");
  if (hltvUrl && !/^https:\/\/www\.hltv\.org\/player\/\d+\/[a-z0-9-]+$/i.test(hltvUrl)) {
    throw new UserError("Ссылка на HLTV должна быть такой: https://www.hltv.org/player/7998/s1mple");
  }
  await sql`
    update players set name = ${name || null}, country = ${country || null}, hltv_url = ${hltvUrl || null}
    where steam_id = ${actor.steam_id}`;
}

export async function setPlayerPhoto(actor: Actor, steamId: string, file: Blob | null) {
  const isOwn = actor.steam_id === steamId;
  if (!isOwn && !(actor.is_admin && file === null)) throw new UserError("Недостаточно прав.");
  await replaceImage({ table: "players", key: "steam_id", column: "photo_id", id: steamId }, file);
}

export async function setAdmin(actor: Actor, steamId: string, isAdmin: boolean) {
  if (!actor.is_owner) throw new UserError("Назначать админов может только владелец.");
  await sql`update players set is_admin = ${isAdmin}::boolean where steam_id = ${steamId}`;
}
