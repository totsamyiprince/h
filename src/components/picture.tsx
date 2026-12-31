import type { Player } from "@/lib/players";

const sizes = { sm: "size-10 text-xs", lg: "size-28 text-2xl sm:size-36" };

function Picture({ src, fallback, size }: { src: string | null; fallback: string; size: keyof typeof sizes }) {
  const box = `${sizes[size]} shrink-0 rounded bg-line`;
  if (!src) return <span aria-hidden className={`${box} grid place-items-center font-semibold text-muted`}>{fallback}</span>;
  // Картинка уже сжата, а имя всегда написано рядом, поэтому alt пустой.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" className={`${box} object-cover`} />;
}

export function PlayerPicture({ player, size = "sm" }: { player: Player; size?: keyof typeof sizes }) {
  const src = player.photo_id ? `/img/${player.photo_id}` : player.avatar_url;
  return <Picture src={src} fallback={player.nickname.slice(0, 2)} size={size} />;
}

export function TeamPicture({ team, size = "sm" }: { team: { logo_id: string | null; tag: string }; size?: keyof typeof sizes }) {
  return <Picture src={team.logo_id && `/img/${team.logo_id}`} fallback={team.tag} size={size} />;
}
