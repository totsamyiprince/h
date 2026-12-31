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
