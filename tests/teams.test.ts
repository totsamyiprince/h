import { player } from "./helpers.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { sql } from "../src/lib/db.ts";
import * as teams from "../src/lib/teams.ts";

const input = { mode: "2x2", name: "Alpha", tag: "ALP" };
const invite = async (id: string) => (await teams.getTeam(id))!.invite_token;

test("одновременно на последнее место входит один", async () => {
  const captain = await player(1);
  const id = await teams.createTeam(captain, input);
  const token = await invite(id);
  await teams.joinTeam(await player(2), token);
  const rivals = [await player(3), await player(4), await player(5)];
  const results = await Promise.allSettled(rivals.map((p) => teams.joinTeam(p, token)));
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  for (const r of results) if (r.status === "rejected") assert.match(r.reason.message, /свободных мест/);
  assert.equal((await teams.getTeam(id))!.members.length, 3);
});

test("одна команда на режим, но режимы независимы", async () => {
  const [a, b] = [await player(1), await player(2)];
  const first = await teams.createTeam(a, input);
  await teams.createTeam(a, { ...input, mode: "5x5" });
  await assert.rejects(teams.createTeam(a, { ...input, name: "Beta" }), /уже состоите/);
  await teams.createTeam(b, { ...input, name: "Beta" });
  await assert.rejects(teams.joinTeam(b, await invite(first)), /уже состоите/);
  assert.equal((await teams.listTeams()).length, 3);
});

test("название занято, пока команда не распущена", async () => {
  const [a, b] = [await player(1), await player(2)];
  const id = await teams.createTeam(a, input);
  await assert.rejects(teams.createTeam(b, { ...input, name: "alpha" }), /уже есть/);
  await teams.disbandTeam(a, id);
  await teams.createTeam(b, input);
  await teams.createTeam(a, { ...input, name: "Again" });
  assert.ok((await teams.getTeam(id))!.disbanded_at);
});

test("приглашение: старая и чужая ссылка", async () => {
  const [a, b] = [await player(1), await player(2)];
  const id = await teams.createTeam(a, input);
  const old = await invite(id);
  await teams.resetInvite(a, id);
  await assert.rejects(teams.joinTeam(b, old), /устарела/);
  const token = await invite(id);
  await teams.disbandTeam(a, id);
  await assert.rejects(teams.joinTeam(b, token), /устарела/);
});

test("права капитана", async () => {
  const [a, b, stranger] = [await player(1), await player(2), await player(3)];
  const id = await teams.createTeam(a, input);
  await teams.joinTeam(b, await invite(id));
  for (const who of [b, stranger]) {
    await assert.rejects(teams.updateTeam(who, id, input), /капитан/);
    await assert.rejects(teams.removeMember(who, id, a.steam_id), /капитан/);
    await assert.rejects(teams.transferCaptain(who, id, who.steam_id), /капитан/);
    await assert.rejects(teams.resetInvite(who, id), /капитан/);
    await assert.rejects(teams.disbandTeam(who, id), /прав/);
    await assert.rejects(teams.setTeamLogo(who, id, null), /прав/);
  }
  await assert.rejects(teams.leaveTeam(a, id), /передайте/);
  await assert.rejects(teams.removeMember(a, id, a.steam_id), /нельзя/);
  await assert.rejects(teams.transferCaptain(a, id, stranger.steam_id), /нет в команде/);
  await teams.transferCaptain(a, id, b.steam_id);
  await teams.leaveTeam(a, id);
  assert.deepEqual((await teams.getTeam(id))!.members.map((m) => m.steam_id), [b.steam_id]);
});

test("админ убирает логотип и распускает, но не правит команду", async () => {
  const [a, admin] = [await player(1), await player(2, { is_admin: true })];
  const id = await teams.createTeam(a, input);
  await assert.rejects(teams.updateTeam(admin, id, input), /капитан/);
  await teams.setTeamLogo(admin, id, null);
  await teams.disbandTeam(admin, id);
  assert.equal((await teams.listTeams()).length, 0);
  assert.equal((await sql`select 1 from team_members`).length, 0);
});

test("плохие данные", async () => {
  const a = await player(1);
  await assert.rejects(teams.createTeam(a, { ...input, name: " x " }), /Название/);
  await assert.rejects(teams.createTeam(a, { ...input, tag: "A B" }), /Тег/);
  await assert.rejects(teams.createTeam(a, { ...input, mode: "9x9" }), /режим/);
  await assert.rejects(teams.leaveTeam(a, "не-uuid"), /не найдена/);
  assert.equal(await teams.getTeam("не-uuid"), null);
});
