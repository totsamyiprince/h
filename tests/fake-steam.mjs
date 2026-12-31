// Имитация Steam для локальной разработки: пускает под любым Steam ID, поэтому только на 127.0.0.1.
import { createServer } from "node:http";

const port = 4010;
const base = `http://127.0.0.1:${port}`;

createServer(async (request, response) => {
  const url = new URL(request.url, base);
  if (url.pathname.startsWith("/ISteamUser")) {
    const id = url.searchParams.get("steamids");
    return response.end(JSON.stringify({ response: { players: [{ personaname: `Игрок ${id.slice(-3)}`, avatarfull: "data:image/gif;base64,R0lGODlhAQABAIAAAHeIqgAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==" }] } }));
  }
  if (request.method === "POST") return response.end("ns:http://specs.openid.net/auth/2.0\nis_valid:true\n");

  response.setHeader("Content-Type", "text/html; charset=utf-8");
  const id = url.searchParams.get("id");
  if (!id) {
    const hidden = `<input type="hidden" name="return_to" value="${encodeURI(url.searchParams.get("openid.return_to") ?? "")}">`;
    return response.end(`<form>${hidden}<label>Steam ID <input name="id" value="76561190000000001" pattern="\\d{17}"></label><button>Войти</button></form>`);
  }
  const claimed = `https://steamcommunity.com/openid/id/${id}`;
  const returnTo = url.searchParams.get("return_to");
  const back = new URL(returnTo);
  const fields = {
    ns: "http://specs.openid.net/auth/2.0",
    mode: "id_res",
    op_endpoint: `${base}/login`,
    claimed_id: claimed,
    identity: claimed,
    return_to: returnTo,
    response_nonce: new Date().toISOString().slice(0, 19) + "Z" + Math.random(),
    signed: "signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle",
    sig: "fake",
  };
  for (const [key, value] of Object.entries(fields)) back.searchParams.set(`openid.${key}`, value);
  response.writeHead(302, { Location: back.href }).end();
}).listen(port, "127.0.0.1", () => console.log(`Имитация Steam: ${base}`));
