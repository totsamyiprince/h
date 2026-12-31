import { randomBytes } from "node:crypto";
import type { TransactionSql } from "postgres";
import { sql, UserError } from "./db.ts";
import { replaceImage } from "./images.ts";
import type { Actor, Player } from "./players.ts";

export type Mode = { id: string; starters: number; substitutes: number };
export type Team = {
  id: string;
  mode: string;
  name: string;
  tag: string;
  logo_id: string | null;
  captain_id: string;
  invite_token: string;
  disbanded_at: Date | null;
};
export type TeamListItem = Omit<Team, "invite_token"> & { members: number; size: number };

const newToken = () => randomBytes(16).toString("base64url");
const isUuid = (id: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);

export const listModes = () => sql<Mode[]>`select * from modes order by starters desc`;

// shortcut: показывает первые 100, добавить страницы, когда команд станет больше
export async function listTeams(search = "", limit = 100): Promise<TeamListItem[]> {
  return sql<TeamListItem[]>`
    select t.id, t.mode, t.name, t.tag, t.logo_id, t.captain_id, t.disbanded_at,
      (select count(*)::int from team_members where team_id = t.id) as members, m.starters + m.substitutes as size
    from teams t join modes m on m.id = t.mode
    where t.disbanded_at is null and position(lower(${search}::text) in lower(t.name || ' ' || t.tag)) > 0
    order by t.created_at desc limit ${limit}::int`;
}

export async function playerTeams(steamId: string): Promise<Team[]> {
  return sql<Team[]>`
    select t.* from teams t join team_members m on m.team_id = t.id
    where m.steam_id = ${steamId} order by t.mode desc`;
}

export async function getTeam(id: string) {
  if (!isUuid(id)) return null;
  const [team] = await sql<Team[]>`select * from teams where id = ${id}`;
  return team ? withMembers(team) : null;
}

export async function getTeamByInvite(token: string) {
  const [team] = await sql<Team[]>`select * from teams where invite_token = ${token} and disbanded_at is null`;
  return team ? withMembers(team) : null;
}

async function withMembers(team: Team) {
  const [mode] = await sql<Mode[]>`select * from modes where id = ${team.mode}`;
  const members = await sql<Player[]>`
    select p.* from team_members m join players p using (steam_id)
    where m.team_id = ${team.id} order by p.steam_id = ${team.captain_id} desc, m.joined_at`;
  return { ...team, size: mode.starters + mode.substitutes, starters: mode.starters, members: [...members] };
}

function validate(input: { name: string; tag: string }) {
  const name = input.name.trim().replace(/\s+/g, " ");
  const tag = input.tag.trim();
  if (name.length < 2 || name.length > 32) throw new UserError("Название: от 2 до 32 символов.");
  if (!/^[\p{L}\p{N}]{2,5}$/u.test(tag)) throw new UserError("Тег: от 2 до 5 букв или цифр.");
  return { name, tag };
}

/** Превращает нарушения уникальности в понятные сообщения. */
async function friendly<T>(work: Promise<T>): Promise<T> {
  try {
    return await work;
  } catch (error) {
    const constraint = (error as { constraint_name?: string }).constraint_name;
    if (constraint === "one_team_per_mode") throw new UserError("Вы уже состоите в команде этого режима.");
    if (constraint === "teams_active_name") throw new UserError("Команда с таким названием уже есть.");
    throw error;
  }
}

/** Блокирует команду до конца транзакции, чтобы параллельные изменения состава шли по очереди. */
async function lockTeam(tx: TransactionSql, id: string): Promise<Team> {
  const [team] = isUuid(id) ? await tx<Team[]>`select * from teams where id = ${id} and disbanded_at is null for update` : [];
  if (!team) throw new UserError("Команда не найдена или распущена.");
  return team;
}

async function asCaptain<T>(actor: Actor, teamId: string, work: (tx: TransactionSql, team: Team) => Promise<T>) {
  return friendly(
    sql.begin(async (tx) => {
      const team = await lockTeam(tx, teamId);
      if (team.captain_id !== actor.steam_id) throw new UserError("Это может сделать только капитан.");
      return work(tx, team);
    }),
  );
}

export async function createTeam(actor: Actor, input: { mode: string; name: string; tag: string }): Promise<string> {
  const { name, tag } = validate(input);
  const [mode] = await sql`select 1 from modes where id = ${input.mode}`;
  if (!mode) throw new UserError("Выберите режим.");
  return friendly(
    sql.begin(async (tx) => {
      const [team] = await tx`
        insert into teams (mode, name, tag, captain_id, invite_token)
        values (${input.mode}, ${name}, ${tag}, ${actor.steam_id}, ${newToken()}) returning id`;
      await tx`insert into team_members (team_id, mode, steam_id) values (${team.id}, ${input.mode}, ${actor.steam_id})`;
      return team.id as string;
    }),
  );
}

export async function updateTeam(actor: Actor, teamId: string, input: { name: string; tag: string }) {
  const { name, tag } = validate(input);
  await asCaptain(actor, teamId, (tx) => tx`update teams set name = ${name}, tag = ${tag} where id = ${teamId}`);
}

export async function setTeamLogo(actor: Actor, teamId: string, file: Blob | null) {
  const team = await getTeam(teamId);
  if (!team || team.disbanded_at) throw new UserError("Команда не найдена или распущена.");
  if (team.captain_id !== actor.steam_id && !(actor.is_admin && file === null)) throw new UserError("Недостаточно прав.");
  await replaceImage({ table: "teams", key: "id", column: "logo_id", id: teamId }, file);
}

export async function joinTeam(actor: Actor, token: string): Promise<string> {
  return friendly(
    sql.begin(async (tx) => {
      const [team] = await tx<Team[]>`
        select * from teams where invite_token = ${token} and disbanded_at is null for update`;
      if (!team) throw new UserError("Ссылка устарела. Попросите у капитана новую.");
      const [{ full }] = await tx`
        select (select count(*) from team_members where team_id = ${team.id}) >= starters + substitutes as full
        from modes where id = ${team.mode}`;
      if (full) throw new UserError("В команде нет свободных мест.");
      await tx`insert into team_members (team_id, mode, steam_id) values (${team.id}, ${team.mode}, ${actor.steam_id})`;
      return team.id;
    }),
  );
}

export async function leaveTeam(actor: Actor, teamId: string) {
  await sql.begin(async (tx) => {
    const team = await lockTeam(tx, teamId);
    if (team.captain_id === actor.steam_id) {
      throw new UserError("Сначала передайте капитанство или распустите команду.");
    }
    await tx`delete from team_members where team_id = ${teamId} and steam_id = ${actor.steam_id}`;
  });
}

export async function removeMember(actor: Actor, teamId: string, steamId: string) {
  await asCaptain(actor, teamId, async (tx, team) => {
    if (steamId === team.captain_id) throw new UserError("Капитана нельзя исключить.");
    await tx`delete from team_members where team_id = ${teamId} and steam_id = ${steamId}`;
  });
}

export async function transferCaptain(actor: Actor, teamId: string, steamId: string) {
  await asCaptain(actor, teamId, async (tx) => {
    const [member] = await tx`select 1 from team_members where team_id = ${teamId} and steam_id = ${steamId}`;
    if (!member) throw new UserError("Этого игрока нет в команде.");
    await tx`update teams set captain_id = ${steamId} where id = ${teamId}`;
  });
}

export async function resetInvite(actor: Actor, teamId: string) {
  await asCaptain(actor, teamId, (tx) => tx`update teams set invite_token = ${newToken()} where id = ${teamId}`);
}

export async function disbandTeam(actor: Actor, teamId: string) {
  await sql.begin(async (tx) => {
    const team = await lockTeam(tx, teamId);
    if (team.captain_id !== actor.steam_id && !actor.is_admin) throw new UserError("Недостаточно прав.");
    await tx`update teams set disbanded_at = now() where id = ${teamId}`;
    await tx`delete from team_members where team_id = ${teamId}`;
  });
}
