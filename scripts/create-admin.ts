// Create (or reset the password of) a staff login for the admin panel at /admin/.
//   npm run admin:create -- you@example.com "Your Name"
// Asks for a password (leave it empty to generate one). Without a terminal, a password is always generated.
// Uses DATABASE_URL from the environment or .env.local / .env (same files Next.js reads).
import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline";
import { loadEnvConfig } from "@next/env";
import { hashPassword } from "../src/server/admin-auth";
import { pool, q1, qv } from "../src/server/db";
import { nowUtc } from "../src/server/time";

loadEnvConfig(process.cwd(), false, { info: () => {}, error: console.error });

const MIN_LENGTH = 10;

function usage(msg?: string): never {
  if (msg) console.error(msg);
  console.error('Usage: npm run admin:create -- email@example.com "Full Name"');
  process.exit(1);
}

/** Read a line without echoing it (the password). */
function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const r = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream };
    let muted = false;
    r._writeToOutput = (s: string) => {
      if (!muted) r.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
    muted = true;
  });
}

function generatePassword(): string {
  // 16 characters from an unambiguous alphabet (~92 bits).
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  return Array.from(randomBytes(16), (b) => alphabet[b % alphabet.length]).join("");
}

async function main() {
  const [emailArg, ...nameParts] = process.argv.slice(2);
  const email = String(emailArg ?? "").trim().toLowerCase();
  const name = nameParts.join(" ").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) usage("Give a valid email address.");
  if (!name) usage("Give the person's name.");

  let password = "";
  let generated = false;
  if (process.stdin.isTTY) {
    password = await askHidden(`Password for ${email} (empty = generate one): `);
    if (password) {
      if (password.length < MIN_LENGTH) usage(`Password must be at least ${MIN_LENGTH} characters.`);
      if ((await askHidden("Repeat password: ")) !== password) usage("Passwords do not match.");
    }
  }
  if (!password) {
    password = generatePassword();
    generated = true;
  }

  const hash = await hashPassword(password);
  const existing = await q1("SELECT id FROM admin_users WHERE lower(email) = ?", [email]);
  if (existing) {
    await qv("UPDATE admin_users SET name = ?, password_hash = ? WHERE id = ? RETURNING id", [name, hash, existing.id]);
    console.log(`Updated ${email} (${name}): new password set. Their existing sessions are logged out.`);
  } else {
    await qv("INSERT INTO admin_users (email, name, password_hash, created_at) VALUES (?, ?, ?, ?) RETURNING id", [email, name, hash, nowUtc()]);
    console.log(`Created staff login ${email} (${name}).`);
  }
  if (generated) console.log(`Password: ${password}\nShare it privately; it is not stored anywhere in plain text.`);
  console.log("Log in at /admin/");
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => pool().end());
