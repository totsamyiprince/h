"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrent, SESSION_COOKIE } from "@/lib/current";
import { UserError } from "@/lib/db";
import * as players from "@/lib/players";
import { deleteSession } from "@/lib/session";
import * as teams from "@/lib/teams";

export type FormState = { error?: string; done?: boolean };

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

function file(form: FormData) {
  const value = form.get("file");
  if (!(value instanceof File)) throw new UserError("Выберите файл.");
  return value;
}

/** Выполняет действие от имени вошедшего игрока. Если work вернул путь, переходит на него. */
async function run(work: (actor: players.Actor) => Promise<string | void>): Promise<FormState> {
  let path: string | void;
  try {
    const actor = await getCurrent();
    if (!actor) throw new UserError("Войдите через Steam.");
    path = await work(actor);
  } catch (error) {
    if (error instanceof UserError) return { error: error.message };
    console.error(error);
    return { error: "Что-то сломалось на сайте. Попробуйте ещё раз." };
  }
  revalidatePath("/", "layout");
  if (path) redirect(path);
  return { done: true };
}

export async function logout() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(token);
  store.delete(SESSION_COOKIE);
  redirect("/");
}

export async function saveProfile(_: FormState, form: FormData) {
  return run((actor) =>
    players.updateProfile(actor, { name: text(form, "name"), country: text(form, "country"), hltvUrl: text(form, "hltv") }),
  );
}
export async function uploadPhoto(_: FormState, form: FormData) {
  return run((actor) => players.setPlayerPhoto(actor, actor.steam_id, file(form)));
}
export async function removePhoto(steamId: string) {
  return run((actor) => players.setPlayerPhoto(actor, steamId, null));
}
export async function setAdmin(steamId: string, isAdmin: boolean) {
  return run((actor) => players.setAdmin(actor, steamId, isAdmin));
}

export async function createTeam(_: FormState, form: FormData) {
  return run(async (actor) => {
    const id = await teams.createTeam(actor, { mode: text(form, "mode"), name: text(form, "name"), tag: text(form, "tag") });
    return `/teams/${id}`;
  });
}
export async function saveTeam(id: string, _: FormState, form: FormData) {
  return run((actor) => teams.updateTeam(actor, id, { name: text(form, "name"), tag: text(form, "tag") }));
}
export async function uploadLogo(id: string, _: FormState, form: FormData) {
  return run((actor) => teams.setTeamLogo(actor, id, file(form)));
}
export async function removeLogo(id: string) {
  return run((actor) => teams.setTeamLogo(actor, id, null));
}
export async function joinTeam(token: string) {
  return run(async (actor) => `/teams/${await teams.joinTeam(actor, token)}`);
}
export async function leaveTeam(id: string) {
  return run((actor) => teams.leaveTeam(actor, id));
}
export async function removeMember(id: string, steamId: string) {
  return run((actor) => teams.removeMember(actor, id, steamId));
}
export async function transferCaptain(id: string, steamId: string) {
  return run((actor) => teams.transferCaptain(actor, id, steamId));
}
export async function resetInvite(id: string) {
  return run((actor) => teams.resetInvite(actor, id));
}
export async function disbandTeam(id: string) {
  return run((actor) => teams.disbandTeam(actor, id));
}
