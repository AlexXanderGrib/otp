// Run the guide's ES module against real session middleware and PostgreSQL.
// The provider, account directory and key vault are local test doubles.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { mock } from "node:test";
import { pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import express from "express";
import session from "express-session";
import passport from "passport";
import request from "supertest";
import { TOTP, parseKeyUri } from "otp-io";

const source = readFileSync("docs/guides/passport-totp.md", "utf8");
const blocks = [...source.matchAll(/^```js\n([\s\S]*?)^```/gm)];
const directory = mkdtempSync("site/.passport-");
const file = resolve(directory, "example.mjs");
const db = new PGlite();
try {
  writeFileSync(file, blocks.map(([, code]) => code).join("\n"));
  const { mount, beginEnrollment, check } = await import(pathToFileURL(file));
  await db.exec(`
    CREATE TABLE totp_keys (
      id integer PRIMARY KEY, user_id integer UNIQUE, active boolean,
      ciphertext text, last_counter bigint NOT NULL
    );
  `);
  mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const { uri, base32 } = beginEnrollment("alice");
  const token = new TOTP(parseKeyUri(uri));
  const first = await token.generateCode();
  const match = await check(base32, first);
  assert.equal(match.counter, token.counter());
  assert.equal(await check(base32, Number(first)), null);
  await db.query("INSERT INTO totp_keys VALUES (1, 7, true, 'fixture', $1)", [
    match.counter
  ]);

  const app = express();
  app.set("trust proxy", "loopback");
  passport.use("oidc", {
    authenticate(req) {
      if (req.get("X-Deny")) this.fail();
      else this.success({ id: 7 });
    }
  });
  mount(app, passport, {
    store: new session.MemoryStore(),
    secret: randomBytes(32).toString("hex"),
    users: { findActive: async (id) => id === 7 && { id } },
    csrf: (req, res, next) =>
      req.get("X-Test") ? next() : res.sendStatus(403),
    limit: (req, res, next) => next(),
    db,
    decrypt(value) {
      assert.equal(value, "fixture");
      return base32;
    }
  });

  const get = (path, cookie = "") =>
    request(app)
      .get(path)
      .set("X-Forwarded-Proto", "https")
      .set("Cookie", cookie);
  const submit = (cookie, code) =>
    request(app)
      .post("/2fa")
      .set("X-Forwarded-Proto", "https")
      .set("Cookie", cookie)
      .set("X-Test", "1")
      .type("form")
      .send({ code });
  const cookieOf = (res) => res.headers["set-cookie"][0].split(";")[0];
  const pending = async () =>
    cookieOf(
      await get("/auth/callback").expect(302).expect("Location", "/2fa")
    );

  await get("/auth/callback").set("X-Deny", "1").expect(401);
  await submit("", first).expect(401);
  const expired = await pending();
  await submit(expired, first).expect(401);
  mock.timers.tick(300001);
  await submit(expired, await token.generateCode()).expect(401);
  const a = await pending();
  const b = await pending();
  await get("/account", a).expect(401);
  await request(app).post("/2fa").set("Cookie", a).expect(403);
  await submit(a, "invalid").expect(401);
  const code = await token.generateCode();
  const results = await Promise.all([submit(a, code), submit(b, code)]);
  const winner = results.findIndex((r) => r.status === 303);
  assert.deepEqual(results.map((r) => r.status).sort(), [303, 401]);
  assert.equal(results[winner].headers.location, "/account");
  const loggedIn = cookieOf(results[winner]);
  assert(![a, b].includes(loggedIn));
  await get("/account", loggedIn).expect(200, { id: 7 });
  await get("/account", a).expect(401);
  await get("/account", b).expect(401);
  mock.timers.tick(30000);
  const fresh = await token.generateCode();
  await submit(loggedIn, fresh).expect(401);
  await submit([a, b][winner], fresh).expect(401);
  await db.exec("UPDATE totp_keys SET active = false");
  await submit(await pending(), fresh).expect(401);
  console.log(
    "Passport callback, enrollment, expiry, replay and session rotation checked"
  );
} finally {
  mock.timers.reset();
  await db.close();
  rmSync(directory, { recursive: true, force: true });
}
