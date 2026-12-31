import "./helpers.ts";
import { player } from "./helpers.ts";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { sql } from "../src/lib/db.ts";
import { createSession, deleteSession, sessionPlayer } from "../src/lib/session.ts";
import { fetchSteamPlayer, loginUrl, verifyLogin } from "../src/lib/steam.ts";

const returnTo = "https://site.test/auth/steam/callback?state=abc";
const id = "https://steamcommunity.com/openid/id/76561198000000001";
const realFetch = globalThis.fetch;
afterEach(() => void (globalThis.fetch = realFetch));

const steamSays = (body: string, status = 200) => {
  globalThis.fetch = async () => new Response(body, { status });
};

function answer(changes: Record<string, string> = {}) {
  const fields: Record<string, string> = {
    ns: "http://specs.openid.net/auth/2.0",
    mode: "id_res",
    op_endpoint: "https://steamcommunity.com/openid/login",
    claimed_id: id,
    identity: id,
    return_to: returnTo,
    response_nonce: new Date().toISOString().slice(0, 19) + "Zabc",
    signed: "signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle",
    sig: "x",
    ...changes,
  };
  return new URLSearchParams(Object.entries(fields).map(([k, v]) => [`openid.${k}`, v]));
}

test("верный ответ даёт SteamID, повтор отклоняется", async () => {
  steamSays("ns:x\nis_valid:true\n");
  const params = answer();
  assert.equal(await verifyLogin(params, returnTo), "76561198000000001");
  await assert.rejects(verifyLogin(params, returnTo), /не подтвердил/);
});

test("Steam сказал нет", async () => {
  steamSays("ns:x\nis_valid:false\n");
  await assert.rejects(verifyLogin(answer(), returnTo), /не подтвердил/);
});

test("подделанные поля отклоняются без запроса к Steam", async () => {
  globalThis.fetch = async () => assert.fail("запроса быть не должно");
  const forged: Record<string, string>[] = [
    { return_to: "https://evil.test/" },
    { op_endpoint: "https://evil.test/" },
    { claimed_id: "https://evil.test/openid/id/76561198000000001" },
    { identity: id.replace(/1$/, "2") },
    { signed: "return_to,response_nonce" },
    { response_nonce: "2020-01-01T00:00:00Zabc" },
    { response_nonce: "" },
    { mode: "cancel" },
  ];
  for (const changes of forged) await assert.rejects(verifyLogin(answer(changes), returnTo), /не подтвердил/, JSON.stringify(changes));
});

test("Steam не отвечает", async () => {
  steamSays("", 503);
  await assert.rejects(verifyLogin(answer(), returnTo), /не отвечает/);
  await assert.rejects(fetchSteamPlayer("76561198000000001"), /не отвечает/);
});

test("адрес входа ведёт обратно на сайт", () => {
  const url = new URL(loginUrl(returnTo));
  assert.equal(url.origin, "https://steamcommunity.com");
  assert.equal(url.searchParams.get("openid.return_to"), returnTo);
  assert.equal(url.searchParams.get("openid.realm"), "https://site.test");
});

test("сессия: живая, истёкшая, удалённая, владелец", async () => {
  const p = await player(1);
  const token = await createSession(p.steam_id);
  assert.equal((await sessionPlayer(token))?.is_admin, false);
  process.env.OWNER_STEAM_ID = p.steam_id;
  assert.equal((await sessionPlayer(token))?.is_owner, true);
  delete process.env.OWNER_STEAM_ID;
  await sql`update sessions set expires_at = now() - interval '1 second'`;
  assert.equal(await sessionPlayer(token), null);
  const second = await createSession(p.steam_id);
  await deleteSession(second);
  assert.equal(await sessionPlayer(second), null);
});
