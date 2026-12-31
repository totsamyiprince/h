export function TeamFields({ name = "", tag = "" }: { name?: string; tag?: string }) {
  return (
    <>
      <label className="block text-sm">
        Название
        <input name="name" required minLength={2} maxLength={32} defaultValue={name} className="input mt-1" />
      </label>
      <label className="block text-sm">
        Тег: от 2 до 5 букв или цифр
        <input name="tag" required minLength={2} maxLength={5} defaultValue={tag} className="input mt-1" />
      </label>
    </>
  );
}
