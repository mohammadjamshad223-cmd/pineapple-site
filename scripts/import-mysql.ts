// Switch-over day: copy the live data from Hostinger's MySQL backup into the new Postgres database.
//
//   DATABASE_URL=postgres://… npx tsx scripts/import-mysql.ts path/to/backup.sql[.gz] [--dry-run]
//
// Reads the INSERT statements of a mysqldump / phpMyAdmin export, replaces the contents of our tables
// with them in ONE transaction (all or nothing), then moves the id counters past the imported ids.
// The backup holds customer details: keep it out of the repo (legacy-export/ and *.sql are git-ignored).
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Client } from "pg";

type Value = string | number | null;
export type Insert = { table: string; columns: string[] | null; rows: Value[][] };

/** Parse every `INSERT INTO t (cols) VALUES (…),(…);` in a MySQL dump. */
export function parseInserts(sql: string): Insert[] {
  const out: Insert[] = [];
  const re = /INSERT\s+(?:IGNORE\s+)?INTO\s+`?([A-Za-z0-9_]+)`?\s*(\(([^)]*)\))?\s*VALUES\s*/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(sql))) {
    const columns = m[3] ? m[3].split(",").map((c) => c.trim().replace(/^`|`$/g, "")) : null;
    let i = re.lastIndex;
    const rows: Value[][] = [];
    for (;;) {
      while (/\s/.test(sql[i])) i++;
      if (sql[i] !== "(") throw new Error(`Expected ( at ${i} in ${m[1]}`);
      i++;
      const row: Value[] = [];
      for (;;) {
        while (/\s/.test(sql[i])) i++;
        const [v, next] = readValue(sql, i);
        row.push(v);
        i = next;
        while (/\s/.test(sql[i])) i++;
        if (sql[i] === ",") { i++; continue; }
        if (sql[i] === ")") { i++; break; }
        throw new Error(`Unexpected ${JSON.stringify(sql[i])} at ${i} in ${m[1]}`);
      }
      rows.push(row);
      while (/\s/.test(sql[i])) i++;
      if (sql[i] === ",") { i++; continue; }
      if (sql[i] === ";") { i++; break; }
      throw new Error(`Unexpected ${JSON.stringify(sql[i])} after a row at ${i} in ${m[1]}`);
    }
    re.lastIndex = i;
    out.push({ table: m[1], columns, rows });
  }
  return out;
}

const ESC: Record<string, string> = { "0": "\0", b: "\b", n: "\n", r: "\r", t: "\t", Z: "\x1a", "\\": "\\", "'": "'", '"': '"', "%": "\\%", _: "\\_" };

function readValue(s: string, i: number): [Value, number] {
  if (s.startsWith("_binary ", i)) i += 8;
  if (s[i] === "'") {
    let v = "";
    i++;
    for (;;) {
      const ch = s[i];
      if (ch === undefined) throw new Error("Unterminated string");
      if (ch === "\\") { v += ESC[s[i + 1]] ?? s[i + 1]; i += 2; continue; }
      if (ch === "'") {
        if (s[i + 1] === "'") { v += "'"; i += 2; continue; }
        return [v, i + 1];
      }
      v += ch;
      i++;
    }
  }
  const tok = /^(NULL|-?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?|0x[0-9A-Fa-f]+)/i.exec(s.slice(i, i + 64));
  if (!tok) throw new Error(`Can't read a value at ${i}: ${s.slice(i, i + 30)}`);
  const t = tok[1];
  const v: Value = /^NULL$/i.test(t) ? null : /^0x/i.test(t) ? Buffer.from(t.slice(2), "hex").toString("utf8") : Number(t);
  return [v, i + t.length];
}

// Parents before children. stripe_events is copied too, so webhook retries stay de-duplicated across the move.
const TABLES = [
  "locations", "opening_hours", "blackout_dates", "items", "item_prices", "item_includes", "upsell_offers",
  "settings", "admin_users", "login_failures", "membership_plans", "membership_prices",
  "bookings", "booking_items", "upsell_events", "stripe_events", "members",
];

async function main() {
  const [file, ...flags] = process.argv.slice(2);
  if (!file) throw new Error("Usage: tsx scripts/import-mysql.ts backup.sql[.gz] [--dry-run]");
  const raw = readFileSync(file);
  const sql = (file.endsWith(".gz") ? gunzipSync(raw) : raw).toString("utf8");
  const byTable = new Map<string, Insert[]>();
  for (const ins of parseInserts(sql)) byTable.set(ins.table, [...(byTable.get(ins.table) ?? []), ins]);
  const unknown = [...byTable.keys()].filter((t) => !TABLES.includes(t));
  if (unknown.length) console.warn(`Skipping tables we don't use: ${unknown.join(", ")}`);
  if (!byTable.has("items") || !byTable.has("locations")) throw new Error("This file has no items/locations rows. Is it the right backup?");

  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  const colsOf = async (t: string) =>
    (await db.query("SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position", [t])).rows.map((r) => r.column_name as string);

  try {
    await db.query("BEGIN");
    await db.query(`TRUNCATE ${TABLES.join(", ")} RESTART IDENTITY`);
    for (const t of TABLES) {
      const ours = await colsOf(t);
      let n = 0;
      for (const ins of byTable.get(t) ?? []) {
        const cols = ins.columns ?? ours;
        const extra = cols.filter((c) => !ours.includes(c));
        if (extra.length) throw new Error(`${t}: the backup has columns the new database lacks: ${extra.join(", ")}`);
        for (const row of ins.rows) {
          if (row.length !== cols.length) throw new Error(`${t}: a row has ${row.length} values for ${cols.length} columns`);
          await db.query(`INSERT INTO ${t} (${cols.join(", ")}) VALUES (${cols.map((_, k) => `$${k + 1}`).join(", ")})`, row);
          n++;
        }
      }
      if (ours.includes("id") && (await db.query("SELECT pg_get_serial_sequence($1, 'id') AS s", [t])).rows[0].s) {
        await db.query(`SELECT setval(pg_get_serial_sequence('${t}', 'id'), COALESCE((SELECT MAX(id) FROM ${t}), 0) + 1, false)`);
      }
      console.log(`${t.padEnd(18)} ${n} rows`);
    }
    if (flags.includes("--dry-run")) {
      await db.query("ROLLBACK");
      console.log("Dry run: nothing was saved.");
    } else {
      await db.query("COMMIT");
      console.log("Imported.");
    }
  } catch (e) {
    await db.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    await db.end();
  }
}

if (process.argv[1]?.endsWith("import-mysql.ts")) main().catch((e) => { console.error(e.message); process.exit(1); });
