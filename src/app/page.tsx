import Link from "next/link";
import { PlayerList, TeamList } from "@/components/lists";
import { getCurrent } from "@/lib/current";
import { listPlayers } from "@/lib/players";
import { listTeams } from "@/lib/teams";

export default async function Home({ searchParams }: PageProps<"/">) {
  const [current, players, teams, { login }] = await Promise.all([getCurrent(), listPlayers("", 5), listTeams("", 5), searchParams]);
  return (
    <>
      {login === "failed" && !current && (
        <p role="alert" className="panel text-danger">Не получилось войти: Steam не ответил или не подтвердил вход. Попробуйте ещё раз.</p>
      )}
      <section className="space-y-4">
        <h1 className="text-3xl font-semibold">Турниры по Counter-Strike 2</h1>
        <p className="max-w-prose text-muted">Войдите через Steam, заполните профиль и соберите команду. Регистрация на турниры откроется здесь же.</p>
        {current && <Link href="/teams/new" className="btn btn-main">Создать команду</Link>}
      </section>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="panel">
          <h2 className="text-lg font-semibold">Новые команды</h2>
          <TeamList teams={teams} />
          <Link href="/teams" className="link text-sm">Все команды</Link>
        </section>
        <section className="panel">
          <h2 className="text-lg font-semibold">Новые игроки</h2>
          <PlayerList players={players} />
          <Link href="/players" className="link text-sm">Все игроки</Link>
        </section>
      </div>
    </>
  );
}
