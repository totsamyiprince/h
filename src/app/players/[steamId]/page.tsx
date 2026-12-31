import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { removePhoto } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { PlayerPicture, TeamPicture } from "@/components/picture";
import { countries } from "@/lib/countries";
import { getCurrent } from "@/lib/current";
import { getPlayer } from "@/lib/players";
import { playerTeams } from "@/lib/teams";

export async function generateMetadata({ params }: PageProps<"/players/[steamId]">): Promise<Metadata> {
  return { title: (await getPlayer((await params).steamId))?.nickname };
}

export default async function PlayerPage({ params }: PageProps<"/players/[steamId]">) {
  const player = await getPlayer((await params).steamId);
  if (!player) notFound();
  const [current, teams] = await Promise.all([getCurrent(), playerTeams(player.steam_id)]);
  const isOwn = current?.steam_id === player.steam_id;

  return (
    <>
      <section className="panel flex flex-wrap items-center gap-6">
        <PlayerPicture player={player} size="lg" />
        <div className="min-w-0 space-y-2">
          <h1 className="text-3xl font-semibold wrap-anywhere">{player.nickname}</h1>
          <p className="text-muted">{[player.name, player.country && countries.get(player.country)].filter(Boolean).join(", ")}</p>
          <p className="flex gap-4 text-sm">
            <a className="link" href={`https://steamcommunity.com/profiles/${player.steam_id}`}>Steam</a>
            {player.hltv_url && <a className="link" href={player.hltv_url} rel="nofollow noreferrer">HLTV</a>}
          </p>
          {isOwn && <Link href="/me" className="btn">Изменить профиль</Link>}
          {!isOwn && current?.is_admin && player.photo_id && (
            <ActionForm action={removePhoto.bind(null, player.steam_id)} confirm="Убрать фото игрока?">
              <button className="btn btn-danger">Убрать фото</button>
            </ActionForm>
          )}
        </div>
      </section>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="panel space-y-2">
          <h2 className="text-lg font-semibold">Статистика</h2>
          <p className="text-muted">Матчей пока нет.</p>
        </section>
        <section className="panel space-y-2">
          <h2 className="text-lg font-semibold">Команды</h2>
          {!teams.length && <p className="text-muted">Пока без команды.</p>}
          <ul className="space-y-3">
            {teams.map((team) => (
              <li key={team.id}>
                <Link href={`/teams/${team.id}`} className="flex items-center gap-3 hover:text-accent">
                  <TeamPicture team={team} />
                  <span className="min-w-0 flex-1 truncate">{team.name}</span>
                  <span className="text-sm text-muted">{team.mode}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
