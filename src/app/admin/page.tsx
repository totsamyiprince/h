import Link from "next/link";
import { notFound } from "next/navigation";
import { removePhoto, setAdmin } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { Search } from "@/components/lists";
import { PlayerPicture } from "@/components/picture";
import { getCurrent } from "@/lib/current";
import { listPlayers } from "@/lib/players";

export const metadata = { title: "Управление" };

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const current = await getCurrent();
  if (!current?.is_admin) notFound();
  const q = String((await searchParams).q ?? "");
  const players = await listPlayers(q);

  return (
    <>
      <h1 className="text-2xl font-semibold">Управление</h1>
      <p className="text-muted">
        {current.is_owner ? "Вы владелец: назначаете админов. " : ""}
        Распустить команду или убрать её логотип можно на <Link href="/teams" className="link">странице команды</Link>.
      </p>
      <Search label="Ник, имя или Steam ID" value={q} />
      {!players.length && <p className="text-muted">Игроков не найдено.</p>}
      <ul className="divide-y divide-line">
        {players.map((player) => {
          const isOwner = player.steam_id === process.env.OWNER_STEAM_ID;
          return (
            <li key={player.steam_id} className="flex flex-wrap items-center gap-3 py-3">
              <Link href={`/players/${player.steam_id}`} className="flex min-w-0 flex-1 basis-48 items-center gap-3 hover:text-accent">
                <PlayerPicture player={player} />
                <span className="truncate">{player.nickname}</span>
              </Link>
              <span className="text-sm text-muted">{isOwner ? "Владелец" : player.is_admin ? "Админ" : "Игрок"}</span>
              {player.photo_id && (
                <ActionForm action={removePhoto.bind(null, player.steam_id)} confirm={`Убрать фото: ${player.nickname}?`}>
                  <button className="btn" aria-label={`Убрать фото: ${player.nickname}`}>Убрать фото</button>
                </ActionForm>
              )}
              {current.is_owner && !isOwner && (
                <ActionForm
                  action={setAdmin.bind(null, player.steam_id, !player.is_admin)}
                  confirm={player.is_admin ? `Снять права админа: ${player.nickname}?` : `Сделать админом: ${player.nickname}?`}
                >
                  <button className="btn" aria-label={`${player.is_admin ? "Снять админа" : "Сделать админом"}: ${player.nickname}`}>
                    {player.is_admin ? "Снять админа" : "Сделать админом"}
                  </button>
                </ActionForm>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
