import { player } from "./helpers.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { sql } from "../src/lib/db.ts";
import { getImage, processImage } from "../src/lib/images.ts";
import { getPlayer, listPlayers, setAdmin, setPlayerPhoto, updateProfile, upsertPlayer } from "../src/lib/players.ts";

const picture = async () =>
  new Blob([new Uint8Array(await sharp({ create: { width: 900, height: 600, channels: 3, background: "red" } })
    .withExif({ IFD0: { Copyright: "secret" } }).jpeg().toBuffer())]);

test("новый вход обновляет ник, но не профиль", async () => {
  const p = await player(1);
  await updateProfile(p, { name: " Иван ", country: "KZ", hltvUrl: "https://www.hltv.org/player/7998/s1mple" });
  await upsertPlayer({ steamId: p.steam_id, nickname: "new", avatarUrl: "https://a.test/a.jpg" });
  const saved = await getPlayer(p.steam_id);
  assert.deepEqual([saved?.nickname, saved?.name, saved?.country], ["new", "Иван", "KZ"]);
});

test("плохие поля профиля", async () => {
  const p = await player(1);
  const ok = { name: "", country: "", hltvUrl: "" };
  await updateProfile(p, ok);
  for (const hltvUrl of ["javascript:alert(1)", "https://evil.test/www.hltv.org/player/1/a", "https://www.hltv.org/player/1/a\"onclick"]) {
    await assert.rejects(updateProfile(p, { ...ok, hltvUrl }), /HLTV/);
  }
  await assert.rejects(updateProfile(p, { ...ok, country: "XX" }), /страну/);
  await assert.rejects(updateProfile(p, { ...ok, name: "a".repeat(61) }), /60/);
});

test("фото: размер, формат, метаданные", async () => {
  const meta = await sharp(await processImage(await picture())).metadata();
  assert.deepEqual([meta.format, meta.width, meta.height, meta.exif], ["webp", 512, 512, undefined]);
  await assert.rejects(processImage(new Blob(["<svg xmlns='http://www.w3.org/2000/svg'/>"], { type: "image/png" })), /JPEG/);
  await assert.rejects(processImage(new Blob([new Uint8Array([0xff, 0xd8, 0xff, 1, 2])])), /JPEG/);
  await assert.rejects(processImage(new Blob([new Uint8Array(4 * 1024 * 1024 + 1)])), /4 МБ/);
  await assert.rejects(processImage(new Blob([])), /Выберите/);
});

test("чужое фото: админ может только убрать, замена удаляет старое", async () => {
  const [p, other, admin] = [await player(1), await player(2), await player(3, { is_admin: true })];
  await setPlayerPhoto(p, p.steam_id, await picture());
  const first = (await getPlayer(p.steam_id))!.photo_id!;
  assert.ok((await getImage(first))!.length > 100);
  await setPlayerPhoto(p, p.steam_id, await picture());
  assert.equal(await getImage(first), null);
  await assert.rejects(setPlayerPhoto(p, p.steam_id, new Blob(["x"])), /JPEG/);
  assert.ok((await getPlayer(p.steam_id))!.photo_id);
  await assert.rejects(setPlayerPhoto(other, p.steam_id, null), /прав/);
  await assert.rejects(setPlayerPhoto(admin, p.steam_id, await picture()), /прав/);
  await setPlayerPhoto(admin, p.steam_id, null);
  assert.equal((await getPlayer(p.steam_id))!.photo_id, null);
  assert.equal((await sql`select 1 from images`).length, 0);
});

test("админов назначает только владелец", async () => {
  const [p, admin, owner] = [await player(1), await player(2, { is_admin: true }), await player(3, { is_admin: true, is_owner: true })];
  await assert.rejects(setAdmin(admin, p.steam_id, true), /владелец/);
  await setAdmin(owner, p.steam_id, true);
  assert.equal((await getPlayer(p.steam_id))!.is_admin, true);
});

test("поиск не считает % и _ шаблоном", async () => {
  await player(1);
  assert.equal((await listPlayers("P1")).length, 1);
  assert.equal((await listPlayers("%")).length, 0);
});

test("посторонняя роль базы ничего не видит", async () => {
  await player(1);
  await sql.begin(async (tx) => {
    await tx.unsafe("do $$ begin create role outsider; exception when duplicate_object then null; end $$; grant usage on schema public to outsider; grant select on all tables in schema public to outsider; set local role outsider");
    assert.equal((await tx`select 1 from players`).length, 0);
  });
});
