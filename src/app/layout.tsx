import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { PlayerPicture } from "@/components/picture";
import { getCurrent } from "@/lib/current";
import { logout } from "./actions";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  title: { default: "Турниры CS2", template: "%s · Турниры CS2" },
  description: "Игроки, команды и турниры по Counter-Strike 2",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const current = await getCurrent();
  return (
    <html lang="ru" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-line">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/" className="font-semibold">Турниры CS2</Link>
            <nav aria-label="Главное меню" className="flex flex-1 gap-4 text-sm">
              <Link href="/players" className="py-2 hover:text-accent">Игроки</Link>
              <Link href="/teams" className="py-2 hover:text-accent">Команды</Link>
              {current?.is_admin && <Link href="/admin" className="py-2 hover:text-accent">Управление</Link>}
            </nav>
            {current ? (
              <div className="flex min-w-0 items-center gap-3">
                <Link href="/me" className="flex min-w-0 items-center gap-2 text-sm hover:text-accent">
                  <PlayerPicture player={current} />
                  <span className="max-w-32 truncate">{current.nickname}</span>
                </Link>
                <form action={logout}><button className="btn">Выйти</button></form>
              </div>
            ) : (
              // Обычная ссылка: Link заранее загрузил бы её и начал вход.
              <a href="/auth/steam" className="btn btn-main">Войти через Steam</a>
            )}
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
