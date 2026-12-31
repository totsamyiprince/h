import { after, beforeEach } from "node:test";
import { readFileSync } from "node:fs";
import type { Actor } from "../src/lib/players.ts";

const url = process.env.TEST_DATABASE_URL ?? "";
// Тесты стирают базу, поэтому только база с «test» в имени.
if (!/test[^/]*$/.test(url)) throw new Error("Задайте TEST_DATABASE_URL с базой, в имени которой есть test");
process.env.DATABASE_URL = url;

const { sql } = await import("../src/lib/db.ts");
const migration = readFileSync(new URL("../supabase/migrations/20261231000000_players_teams.sql", import.meta.url), "utf8");

beforeEach(async () => {
  await sql.unsafe(`set client_min_messages = warning; drop schema public cascade; create schema public; ${migration}`);
});
after(() => sql.end());

export async function player(n: number, rights: Partial<Actor> = {}): Promise<Actor> {
  const steam_id = "7656119" + String(n).padStart(10, "0");
  await sql`insert into players (steam_id, nickname) values (${steam_id}, ${"p" + n})`;
  return { steam_id, is_admin: false, is_owner: false, ...rights };
}
