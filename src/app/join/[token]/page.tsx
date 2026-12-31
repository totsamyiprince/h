import { joinTeam } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { TeamPicture } from "@/components/picture";
import { getCurrent } from "@/lib/current";
import { getTeamByInvite } from "@/lib/teams";

export const metadata = { title: "Приглашение", referrer: "no-referrer" as const, robots: { index: false } };

export default async function JoinPage({ params }: PageProps<"/join/[token]">) {
  const { token } = await params;
  const [team, current] = await Promise.all([getTeamByInvite(token), getCurrent()]);
  if (!team) {
    return (
      <>
        <h1 className="text-2xl font-semibold">Ссылка устарела</h1>
        <p className="text-muted">Попросите у капитана новую.</p>
      </>
    );
  }
  return (
    <section className="panel max-w-lg space-y-4">
      <TeamPicture team={team} size="lg" />
      <h1 className="text-2xl font-semibold wrap-anywhere">Вас зовут в команду {team.name}</h1>
      <p className="text-muted">{team.mode}, в составе {team.members.length} из {team.size}</p>
      {current ? (
        <ActionForm action={joinTeam.bind(null, token)} className="space-y-3">
          <button className="btn btn-main">Вступить</button>
        </ActionForm>
      ) : (
        <a href={`/auth/steam?next=${encodeURIComponent(`/join/${token}`)}`} className="btn btn-main">Войти через Steam</a>
      )}
    </section>
  );
}
