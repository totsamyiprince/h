/** Публичный адрес сайта: на Vercel определяется сам, иначе берётся из SITE_URL. */
export function siteUrl() {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return process.env.SITE_URL ?? (vercel ? `https://${vercel}` : "http://localhost:3000");
}

/** Оставляет только адреса внутри сайта, чтобы после входа не увести игрока на чужой. */
export function safePath(path: string | null | undefined) {
  if (!path?.startsWith("/")) return "/";
  const url = new URL(path, siteUrl());
  return url.origin === new URL(siteUrl()).origin ? url.pathname + url.search : "/";
}
