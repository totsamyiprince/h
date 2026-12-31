import { createTeam } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { TeamFields } from "@/components/team-fields";
import { requireCurrent } from "@/lib/current";
import { listModes } from "@/lib/teams";

export const metadata = { title: "Новая команда" };

export default async function NewTeamPage() {
  await requireCurrent("/teams/new");
  const modes = await listModes();
  return (
    <>
      <h1 className="text-2xl font-semibold">Новая команда</h1>
      <ActionForm action={createTeam} className="panel max-w-lg space-y-4">
        <label className="block text-sm">
          Режим
          <select name="mode" className="input mt-1">
            {modes.map((mode) => (
              <option key={mode.id} value={mode.id}>{mode.id} (основных {mode.starters}, запасных {mode.substitutes})</option>
            ))}
          </select>
        </label>
        <TeamFields />
        <p className="text-sm text-muted">Вы станете капитаном. Для турниров 1×1 команда не нужна.</p>
        <button className="btn btn-main">Создать</button>
      </ActionForm>
    </>
  );
}
