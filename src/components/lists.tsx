import Link from "next/link";
import { countries } from "@/lib/countries";
import type { Player } from "@/lib/players";
import type { TeamListItem } from "@/lib/teams";
import { PlayerPicture, TeamPicture } from "./picture";

const row = "flex min-h-16 items-center gap-3 py-3 hover:text-accent";

export function PlayerList({ players }: { players: Player[] }) {
  if (!players.length) return <p className="py-4 text-muted">Игроков не найдено.</p>;
  return (
    <ul className="divide-y divide-line">
      {players.map((player) => (
        <li key={player.steam_id}>
          <Link href={`/players/${player.steam_id}`} className={row}>
            <PlayerPicture player={player} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{player.nickname}</span>
              <span className="block truncate text-sm text-muted">
                {[player.name, player.country && countries.get(player.country)].filter(Boolean).join(", ")}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function TeamList({ teams }: { teams: TeamListItem[] }) {
  if (!teams.length) return <p className="py-4 text-muted">Команд не найдено.</p>;
  return (
    <ul className="divide-y divide-line">
      {teams.map((team) => (
        <li key={team.id}>
          <Link href={`/teams/${team.id}`} className={row}>
            <TeamPicture team={team} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{team.name}</span>
              <span className="block text-sm text-muted">{team.tag}</span>
            </span>
            <span className="text-right text-sm text-muted">
              {team.mode}
              <span className="block">{team.members} из {team.size}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Search({ label, value }: { label: string; value: string }) {
  return (
    <form role="search" className="flex items-end gap-2">
      <label className="flex-1 text-sm">
        {label}
        <input type="search" name="q" defaultValue={value} className="input mt-1" />
      </label>
      <button className="btn">Найти</button>
    </form>
  );
}
