import { sql, UserError } from "./db.ts";

const OPENID_NS = "http://specs.openid.net/auth/2.0";
const NONCE_MAX_AGE_MS = 5 * 60_000;

// Переопределяются только для локальной имитации Steam.
const openidUrl = () => process.env.STEAM_OPENID_URL ?? "https://steamcommunity.com/openid/login";
const apiUrl = () => process.env.STEAM_API_URL ?? "https://api.steampowered.com";

export function loginUrl(returnTo: string) {
  const params = new URLSearchParams({
    "openid.ns": OPENID_NS,
    "openid.mode": "checkid_setup",
    "openid.return_to": returnTo,
    "openid.realm": new URL(returnTo).origin,
    "openid.identity": `${OPENID_NS}/identifier_select`,
    "openid.claimed_id": `${OPENID_NS}/identifier_select`,
  });
  return `${openidUrl()}?${params}`;
}

/** Проверяет ответ Steam и возвращает SteamID64. */
export async function verifyLogin(params: URLSearchParams, returnTo: string): Promise<string> {
  const get = (name: string) => params.get(`openid.${name}`) ?? "";
  const failed = new UserError("Steam не подтвердил вход. Попробуйте ещё раз.");

  const steamId = /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/.exec(get("claimed_id"))?.[1];
  const signed = get("signed").split(",");
  const required = ["op_endpoint", "claimed_id", "identity", "return_to", "response_nonce"];
  const nonce = get("response_nonce");
  const nonceAge = Date.now() - Date.parse(nonce.slice(0, 20));
  if (
    !steamId ||
    get("ns") !== OPENID_NS ||
    get("mode") !== "id_res" ||
    get("op_endpoint") !== openidUrl() ||
    get("identity") !== get("claimed_id") ||
    get("return_to") !== returnTo ||
    !required.every((field) => signed.includes(field)) ||
    !(Math.abs(nonceAge) < NONCE_MAX_AGE_MS)
  ) {
    throw failed;
  }

  const body = new URLSearchParams([...params].filter(([key]) => key.startsWith("openid.")));
  body.set("openid.mode", "check_authentication");
  const answer = await steamFetch(openidUrl(), { method: "POST", body });
  if (!/^is_valid:true$/m.test(await answer.text())) throw failed;

  await sql`delete from steam_nonces where created_at < now() - interval '1 day'`;
  const fresh = await sql`insert into steam_nonces (nonce) values (${nonce}) on conflict do nothing returning nonce`;
  if (!fresh.length) throw failed;
  return steamId;
}

export async function fetchSteamPlayer(steamId: string) {
  const query = new URLSearchParams({ key: process.env.STEAM_API_KEY ?? "", steamids: steamId });
  const answer = await steamFetch(`${apiUrl()}/ISteamUser/GetPlayerSummaries/v2/?${query}`);
  const player = (await answer.json()).response?.players?.[0];
  if (!player) throw new UserError("Steam не отдал данные профиля. Попробуйте ещё раз.");
  return {
    steamId,
    nickname: String(player.personaname).slice(0, 64),
    avatarUrl: String(player.avatarfull),
  };
}

async function steamFetch(url: string, init?: RequestInit) {
  const answer = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(10_000) }).catch(() => null);
  if (!answer?.ok) {
    // Без адреса: в нём ключ API.
    console.error("Steam request failed", answer?.status ?? "no response");
    throw new UserError("Steam сейчас не отвечает. Попробуйте через минуту.");
  }
  return answer;
}
