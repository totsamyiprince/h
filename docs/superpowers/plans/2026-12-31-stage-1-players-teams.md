# Этап 1: игроки и команды. План

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Выполняется в одной сессии, задача за задачей.

**Goal:** вход через Steam, профили с фото, команды с приглашениями, роли.
**Architecture:** страницы Next.js рендерятся на сервере и зовут функции из `src/lib`, которые проверяют права и ходят в Postgres. Браузер к базе не обращается.
**Tech Stack:** Next.js 16, Postgres (Supabase) через `postgres`, `sharp`, `node:test`.
**Spec:** `docs/superpowers/specs/2026-12-31-cs2-tournaments-design.md`

## Global Constraints
- Права проверяются внутри функций `src/lib`, не только в интерфейсе.
- Ошибка для пользователя: `UserError` с русским текстом. Остальные ошибки наружу не показываются.
- Фото: JPEG, PNG, WebP до 4 МБ, на выходе WebP 512×512 без метаданных. Хранятся в таблице `images`, а не в Supabase Storage: не нужен ещё один ключ.
- Секреты только в переменных окружения: `DATABASE_URL`, `STEAM_API_KEY`, `OWNER_STEAM_ID`, `SITE_URL`.
- `cacheComponents` выключен: каждая страница зависит от сессии.

## Review Focus
- Два игрока занимают последнее место одновременно: войти должен один.
- Повтор ссылки возврата от Steam: второй вход отклонён.
- Вход, начатый в чужом браузере (login CSRF): отклонён по cookie `state`.
- Файл `.png`, внутри которого SVG или текст: отклонён.
- `javascript:`-ссылка в поле HLTV: отклонена.

## Задачи
### Task 1: база
Files: `supabase/migrations/20261231000000_players_teams.sql`, `src/lib/db.ts`, `tests/helpers.ts`.
Produces: `sql`, `UserError`. Таблицы `players, sessions, steam_nonces, images, modes, teams, team_members`; RLS включён без правил.
- [x] Миграция применяется к пустой базе; анонимная роль не читает таблицы.

### Task 2: Steam и сессии
Files: `src/lib/steam.ts`, `src/lib/session.ts`, `src/app/auth/steam/route.ts`, `src/app/auth/steam/callback/route.ts`; test `tests/steam.test.ts`.
Produces: `loginUrl(returnTo)`, `verifyLogin(params, returnTo): Promise<string>`, `fetchSteamPlayer(id)`, `createSession(id)`, `sessionPlayer(token)`, `deleteSession(token)`.
- [x] Тесты: верный ответ, отказ Steam, чужой `return_to`, чужой `op_endpoint`, неподписанное поле, старый и повторный nonce, истёкшая сессия.

### Task 3: профили, фото, роли
Files: `src/lib/players.ts`, `src/lib/images.ts`; test `tests/players.test.ts`.
Produces: `upsertPlayer`, `updateProfile(actor, input)`, `setPlayerPhoto(actor, steamId, file|null)`, `setAdmin(actor, steamId, on)`, `processImage(file)`.
- [x] Тесты: ссылка HLTV, страна, права ролей, формат и размер файла, удаление метаданных.

### Task 4: команды
Files: `src/lib/teams.ts`; test `tests/teams.test.ts`.
Produces: `createTeam, updateTeam, setTeamLogo, joinTeam, leaveTeam, removeMember, transferCaptain, resetInvite, disbandTeam`.
- [x] Тесты: лимит состава, одновременное вступление, одна команда на режим, старая ссылка, права капитана и админа, выход капитана.

### Task 5: страницы
Files: `src/app/**`, `src/components/**`.
- [x] Главная, игроки, игрок, мой профиль, команды, команда, создание, приглашение, управление, 404 и ошибка.

### Task 6: проверка
- [x] `tests/fake-steam.mjs` имитирует Steam. В браузере: вход, фото, команда, вступление второго игрока, админ. Ширина 375 px, клавиатура.
- [x] README: настройка и публикация. `npm test`, `npm run lint`, `npm run build`.
