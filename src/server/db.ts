// Postgres access for the booking server. Queries keep the old PHP code's `?` placeholders.
import { Pool, type PoolClient, type QueryResultRow } from "pg";

export type Row = QueryResultRow;
export type Exec = { query: Pool["query"] };

const g = globalThis as unknown as { __paPool?: Pool };

export function pool(): Pool {
  if (!g.__paPool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    g.__paPool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 });
  }
  return g.__paPool;
}

/** `?` → `$1, $2, …` (none of our SQL has a literal question mark). */
function pg(sql: string) {
  let n = 0;
  return sql.replace(/\?/g, () => `$${++n}`);
}

export async function q<T extends Row = Row>(sql: string, params: unknown[] = [], db: Exec = pool()): Promise<T[]> {
  const res = await db.query<T>(pg(sql), params as unknown[]);
  return res.rows;
}

export async function q1<T extends Row = Row>(sql: string, params: unknown[] = [], db: Exec = pool()): Promise<T | null> {
  return (await q<T>(sql, params, db))[0] ?? null;
}

/** First column of the first row, or null. */
export async function qv<T = unknown>(sql: string, params: unknown[] = [], db: Exec = pool()): Promise<T | null> {
  const row = await q1(sql, params, db);
  return row ? (Object.values(row)[0] as T) : null;
}

export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool().connect();
  try {
    await c.query("BEGIN");
    const out = await fn(c);
    await c.query("COMMIT");
    return out;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

/** Serialise writers for one location (same as the old `SELECT … FOR UPDATE`), so two customers can't take the last slot. */
export async function lockLocation(c: PoolClient, locationId: string) {
  await c.query("SELECT id FROM locations WHERE id = $1 FOR UPDATE", [locationId]);
}

export async function setting(key: string, def: string, db: Exec = pool()): Promise<string> {
  const v = await qv<string>("SELECT v FROM settings WHERE k = ?", [key], db);
  return v === null ? def : String(v);
}
