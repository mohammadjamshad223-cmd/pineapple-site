// Runs before every build (see package.json "build").
// Empty database → creates the tables and loads the starting data, in one transaction.
// Tables already there → changes nothing. So it is safe on every deploy, and after the
// switch-over import it never touches the real data.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "pg";

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) {
    console.log("db-setup: no DATABASE_URL, skipped.");
    return;
  }
  const c = new Client({ connectionString: url });
  await c.connect();
  try {
    const { rows } = await c.query("SELECT to_regclass('public.locations') IS NOT NULL AS ready");
    if (rows[0].ready) {
      console.log("db-setup: tables already exist, nothing changed.");
      return;
    }
    const dir = join(process.cwd(), "db");
    const sql = readFileSync(join(dir, "schema.sql"), "utf8") + "\n" + readFileSync(join(dir, "seed.sql"), "utf8");
    await c.query("BEGIN");
    try {
      await c.query(sql);
      await c.query("COMMIT");
    } catch (e) {
      await c.query("ROLLBACK");
      throw e;
    }
    console.log("db-setup: created the tables and loaded the starting data.");
  } finally {
    await c.end();
  }
}

main().catch((e) => {
  console.error("db-setup failed:", e);
  process.exit(1);
});
