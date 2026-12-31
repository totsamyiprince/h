import Link from "next/link";
import { removePhoto, saveProfile, uploadPhoto } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { PlayerPicture } from "@/components/picture";
import { countries } from "@/lib/countries";
import { requireCurrent } from "@/lib/current";

export const metadata = { title: "Мой профиль" };

export default async function MePage() {
  const me = await requireCurrent("/me");
  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold">Мой профиль</h1>
        <Link href={`/players/${me.steam_id}`} className="link text-sm">Как его видят другие</Link>
      </div>
      <div className="grid items-start gap-6 md:grid-cols-2">
        <section className="panel space-y-4">
          <h2 className="text-lg font-semibold">Фото</h2>
          <PlayerPicture player={me} size="lg" />
          <ActionForm action={uploadPhoto} className="space-y-3">
            <label className="block text-sm">
              JPEG, PNG или WebP до 4 МБ
              <input type="file" name="file" required accept="image/jpeg,image/png,image/webp" className="input mt-1" />
            </label>
            <button className="btn btn-main">Загрузить фото</button>
          </ActionForm>
          {me.photo_id && (
            <ActionForm action={removePhoto.bind(null, me.steam_id)}>
              <button className="btn">Вернуть аватар Steam</button>
            </ActionForm>
          )}
        </section>
        <section className="panel space-y-4">
          <h2 className="text-lg font-semibold">О себе</h2>
          <p className="text-sm text-muted">Ник берётся из Steam при каждом входе.</p>
          <ActionForm action={saveProfile} className="space-y-3">
            <label className="block text-sm">
              Имя
              <input name="name" maxLength={60} defaultValue={me.name ?? ""} autoComplete="name" className="input mt-1" />
            </label>
            <label className="block text-sm">
              Страна
              <select name="country" defaultValue={me.country ?? ""} className="input mt-1">
                <option value="">Не указана</option>
                {[...countries].map(([code, name]) => <option key={code} value={code}>{name}</option>)}
              </select>
            </label>
            <label className="block text-sm">
              Ссылка на профиль HLTV, если есть
              <input name="hltv" type="url" defaultValue={me.hltv_url ?? ""} placeholder="https://www.hltv.org/player/…" className="input mt-1" />
            </label>
            <button className="btn btn-main">Сохранить</button>
          </ActionForm>
        </section>
      </div>
    </>
  );
}
