import { PlayerList, Search } from "@/components/lists";
import { listPlayers } from "@/lib/players";

export const metadata = { title: "Игроки" };

export default async function PlayersPage({ searchParams }: PageProps<"/players">) {
  const q = String((await searchParams).q ?? "");
  return (
    <>
      <h1 className="text-2xl font-semibold">Игроки</h1>
      <Search label="Ник, имя или Steam ID" value={q} />
      <PlayerList players={await listPlayers(q)} />
    </>
  );
}
