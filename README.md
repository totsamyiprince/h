# h

Стартовый проект: Next.js, TypeScript, Tailwind CSS. Нужен Node.js 22+.

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint
npm run build
```

Инструменты:

```bash
npx vercel@latest  # публикация сайта (скачается при запуске, нужен аккаунт Vercel)
npx supabase       # база данных и авторизация (ставится с проектом, нужен аккаунт Supabase; локально ещё и Docker)
```

Ключи храните в `.env.local`, в git он не попадает.

## Скиллы для Claude Code

Лежат в `.claude/skills`, обновляются вручную копированием из источника:

- Superpowers (все папки, кроме `frontend-ui-engineering`): [obra/superpowers](https://github.com/obra/superpowers) 7.1.0, коммит `522986d`, без стартового хука: его заменяет импорт в `CLAUDE.md`
- `frontend-ui-engineering`: [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills), коммит `abeb209`
