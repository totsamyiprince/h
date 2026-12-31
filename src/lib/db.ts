import postgres, { type Sql } from "postgres";

/** Ошибка, текст которой можно показать пользователю. */
export class UserError extends Error {}

const globalForDb = globalThis as { sql?: Sql };

// prepare и max_pipeline: иначе запросы зависают на пулере Supabase (порт 6543).
export const sql = (globalForDb.sql ??= postgres(process.env.DATABASE_URL!, {
  prepare: false,
  max_pipeline: 1,
  max: 5,
  idle_timeout: 20,
}));
