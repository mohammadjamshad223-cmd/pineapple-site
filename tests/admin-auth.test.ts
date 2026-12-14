// Admin login helpers: PHP password_hash() compatibility and the signed session token. No database needed.
import assert from "node:assert/strict";
import { test } from "node:test";
import bcrypt from "bcryptjs";
import { makeSessionToken, SESSION_MAX_AGE_S, tokenUserId, verifyPassword, verifySessionToken } from "../src/server/admin-auth";

test("verifies PHP $2y$ bcrypt hashes and bcryptjs $2a$/$2b$ hashes", async () => {
  const hash = bcrypt.hashSync("correct horse", 4);
  const php = `$2y$${hash.slice(4)}`;
  assert.equal(await verifyPassword("correct horse", php), true);
  assert.equal(await verifyPassword("wrong", php), false);
  assert.equal(await verifyPassword("correct horse", hash), true);
  assert.equal(await verifyPassword("correct horse", `$2a$${hash.slice(4)}`), true);
  // A real hash made by PHP 8 password_hash('secret123', PASSWORD_BCRYPT, ['cost' => 4]).
  const realPhp = "$2y$04$81.k.qEwNVAPcsX///Gi.uM4EuQk9mxLatqjQKfF/tq47cOJNSDTi";
  assert.equal(await verifyPassword("secret123", realPhp), true);
  assert.equal(await verifyPassword("secret124", realPhp), false);
  assert.equal(await verifyPassword("x", ""), false);
  assert.equal(await verifyPassword("x", "plaintext"), false);
});

test("session tokens are signed, bound to the password hash, and expire", () => {
  const now = Date.now();
  const t = makeSessionToken("s3cret", 7, "$2y$10$hash", now);
  assert.equal(tokenUserId(t), 7);
  assert.equal(verifySessionToken("s3cret", t, "$2y$10$hash", now), true);
  assert.equal(verifySessionToken("other", t, "$2y$10$hash", now), false, "wrong secret");
  assert.equal(verifySessionToken("s3cret", t, "$2y$10$changed", now), false, "password changed");
  assert.equal(verifySessionToken("s3cret", t.replace("v1.7.", "v1.8."), "$2y$10$hash", now), false, "tampered user id");
  assert.equal(verifySessionToken("s3cret", t, "$2y$10$hash", now + (SESSION_MAX_AGE_S + 5) * 1000), false, "expired");
  assert.equal(tokenUserId("garbage"), null);
});
