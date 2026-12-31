import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import * as actions from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { CopyField } from "@/components/copy-field";
import { PlayerPicture, TeamPicture } from "@/components/picture";
import { TeamFields } from "@/components/team-fields";
import { getCurrent } from "@/lib/current";
import { siteUrl } from "@/lib/site";
import { getTeam } from "@/lib/teams";

export async function generateMetadata({ params }: PageProps<"/teams/[id]">): Promise<Metadata> {
  return { title: (await getTeam((await params).id))?.name };
}

export default async function TeamPage({ params }: PageProps<"/teams/[id]">) {
  const [team, current] = await Promise.all([getTeam((await params).id), getCurrent()]);
  if (!team) notFound();
  const isActive = !team.disbanded_at;
  const isCaptain = isActive && current?.steam_id === team.captain_id;
  const isMember = team.members.some((member) => member.steam_id === current?.steam_id);
  const canModerate = isActive && (isCaptain || current?.is_admin);

  return (
    <>
      <section className="panel flex flex-wrap items-center gap-6">
        <TeamPicture team={team} size="lg" />
        <div className="min-w-0 space-y-2">
          <h1 className="text-3xl font-semibold wrap-anywhere">{team.name}</h1>
          <p className="text-muted">{team.tag}, {team.mode}</p>
          {!isActive && <p className="text-danger">Команда распущена</p>}
          {isMember && !isCaptain && (
            <ActionForm action={actions.leaveTeam.bind(null, team.id)} confirm="Выйти из команды?">
              <button className="btn">Выйти из команды</button>
            </ActionForm>
          )}
        </div>
      </section>

      {isActive && (
        <section className="panel">
          <h2 className="text-lg font-semibold">Состав: {team.members.length} из {team.size}</h2>
          <ul className="divide-y divide-line">
            {team.members.map((member) => (
              <li key={member.steam_id} className="flex flex-wrap items-center gap-3 py-3">
                <Link href={`/players/${member.steam_id}`} className="flex min-w-0 flex-1 basis-48 items-center gap-3 hover:text-accent">
                  <PlayerPicture player={member} />
                  <span className="truncate">{member.nickname}</span>
                </Link>
                {member.steam_id === team.captain_id && <span className="text-sm text-muted">Капитан</span>}
                {isCaptain && member.steam_id !== team.captain_id && (
                  <>
                    <ActionForm action={actions.transferCaptain.bind(null, team.id, member.steam_id)} confirm={`Сделать капитаном ${member.nickname}? Вы потеряете управление командой.`}>
                      <button className="btn" aria-label={`Сделать капитаном: ${member.nickname}`}>Сделать капитаном</button>
                    </ActionForm>
                    <ActionForm action={actions.removeMember.bind(null, team.id, member.steam_id)} confirm={`Исключить ${member.nickname}?`}>
                      <button className="btn btn-danger" aria-label={`Исключить: ${member.nickname}`}>Исключить</button>
                    </ActionForm>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {isCaptain && (
        <div className="grid items-start gap-6 md:grid-cols-2">
          <section className="panel space-y-4">
            <h2 className="text-lg font-semibold">Пригласить игроков</h2>
            <CopyField label="Отправьте эту ссылку своим" value={`${siteUrl()}/join/${team.invite_token}`} />
            <ActionForm action={actions.resetInvite.bind(null, team.id)} confirm="Старая ссылка перестанет работать. Продолжить?">
              <button className="btn">Сделать новую ссылку</button>
            </ActionForm>
          </section>
          <section className="panel space-y-4">
            <h2 className="text-lg font-semibold">Данные команды</h2>
            <ActionForm action={actions.saveTeam.bind(null, team.id)} className="space-y-3">
              <TeamFields name={team.name} tag={team.tag} />
              <button className="btn btn-main">Сохранить</button>
            </ActionForm>
            <ActionForm action={actions.uploadLogo.bind(null, team.id)} className="space-y-3">
              <label className="block text-sm">
                Логотип: JPEG, PNG или WebP до 4 МБ
                <input type="file" name="file" required accept="image/jpeg,image/png,image/webp" className="input mt-1" />
              </label>
              <button className="btn">Загрузить логотип</button>
            </ActionForm>
          </section>
        </div>
      )}

      {canModerate && (
        <div className="flex flex-wrap gap-3">
          {team.logo_id && (
            <ActionForm action={actions.removeLogo.bind(null, team.id)} confirm="Убрать логотип?">
              <button className="btn">Убрать логотип</button>
            </ActionForm>
          )}
          <ActionForm action={actions.disbandTeam.bind(null, team.id)} confirm={`Распустить команду ${team.name}? Вернуть её нельзя.`}>
            <button className="btn btn-danger">Распустить команду</button>
          </ActionForm>
        </div>
      )}
    </>
  );
}
