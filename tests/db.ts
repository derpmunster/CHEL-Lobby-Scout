import { PGlite } from '@electric-sql/pglite';
import { readdirSync, readFileSync } from 'node:fs';

/** An in-memory Postgres with the parts of Supabase our migrations rely on. */
export async function testDatabase() {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;`);
  const dir = new URL('../supabase/migrations/', import.meta.url);
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'));
  /** Runs SQL as a signed-in user, or as a visitor when uid is null. */
  const as = (uid: string | null, sql: string, params: unknown[] = []) => db.transaction(async (tx) => {
    await tx.exec(`set local role ${uid ? 'authenticated' : 'anon'}`);
    await tx.query(`select set_config('test.uid', $1, true)`, [uid ?? '']);
    return (await tx.query<Record<string, unknown>>(sql, params));
  });
  return { db, as };
}
