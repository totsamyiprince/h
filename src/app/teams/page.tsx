import Link from "next/link";
import { Search, TeamList } from "@/components/lists";
import { listTeams } from "@/lib/teams";

export const metadata = { title: "Команды" };

export default async function TeamsPage({ searchParams }: PageProps<"/teams">) {
  const q = String((await searchParams).q ?? "");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Команды</h1>
        <Link href="/teams/new" prefetch={false} className="btn btn-main">Создать команду</Link>
      </div>
      <Search label="Название или тег" value={q} />
      <TeamList teams={await listTeams(q)} />
    </>
  );
}
