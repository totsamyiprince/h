# Турниры CS2

Сайт для турниров по Counter-Strike 2: Next.js, Postgres (Supabase), вход через Steam. Замысел и этапы: `docs/superpowers/specs`. Сейчас готов этап 1: игроки, профили, команды, роли.

## Публикация

1. **Supabase:** создайте проект, откройте SQL Editor и выполните `supabase/migrations/20261231000000_players_teams.sql`. В Connect скопируйте строку Transaction pooler (порт 6543).
2. **Vercel:** импортируйте этот репозиторий и до первой публикации задайте переменные:
   - `DATABASE_URL`: строка из Supabase с паролем базы
   - `STEAM_API_KEY`: ключ с https://steamcommunity.com/dev/apikey
   - `OWNER_STEAM_ID`: ваш SteamID64, 17 цифр
   - `SITE_URL`: адрес сайта, если у него свой домен. Без него берётся адрес Vercel.

Ключи не храните в репозитории: он публичный.

## Разработка

Нужны Node.js 22.18+ и Postgres.

```bash
npm install
createdb h_dev && psql h_dev -f supabase/migrations/20261231000000_players_teams.sql
cp .env.example .env.local     # заполнить
node tests/fake-steam.mjs      # вход без настоящего Steam, в отдельном окне
npm run dev                    # http://localhost:3000
```

Проверки. Тесты стирают базу из `TEST_DATABASE_URL`, поэтому нужна отдельная:

```bash
createdb h_test
TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5432/h_test npm test
npm run lint
npm run build
```

## Скиллы для Claude Code

Лежат в `.claude/skills`, обновляются вручную копированием из источника:

- Superpowers (все папки, кроме `frontend-ui-engineering`): [obra/superpowers](https://github.com/obra/superpowers) 7.1.0, коммит `522986d`, без стартового хука: его заменяет импорт в `CLAUDE.md`
- `frontend-ui-engineering`: [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills), коммит `abeb209`
