"use client";

export default function ErrorPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Что-то сломалось</h1>
      <p className="text-muted">Обновите страницу. Если не поможет, зайдите чуть позже.</p>
      <button className="btn" onClick={() => location.reload()}>Обновить</button>
    </>
  );
}
