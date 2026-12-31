import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Страница не найдена</h1>
      <Link href="/" className="link">На главную</Link>
    </>
  );
}
