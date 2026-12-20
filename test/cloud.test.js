import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { sandbox } from "../server/local.js";
import handler, { disconnect } from "../api/cloud.js";
import { blank } from "../src/model.js";
import pg from "pg";
import { connect } from "../server/database.js";

test("Neon-style default grants cannot expose Brainbook tables", async (t) => {
  const db = await sandbox();
  const setup = new pg.Pool({ connectionString: db.connectionString });
  t.after(async () => {
    await setup.end();
    await db.stop();
  });
  await setup.query(`
    create role authenticated;
    create role anonymous;
    alter default privileges in schema public grant select,insert,update,delete on tables to authenticated, anonymous;
  `);
  const service = await connect(
    db.connectionString,
    db.secret,
    "http://localhost:5180",
  );
  await service.pool.end();
  const { rows } = await setup.query(`
    select relname, relrowsecurity,
      has_table_privilege('authenticated',oid,'select,insert,update,delete') as member,
      has_table_privilege('anonymous',oid,'select,insert,update,delete') as guest
    from pg_class where relnamespace='public'::regnamespace and relkind='r'
  `);
  assert.equal(rows.length, 9);
  for (const row of rows) {
    assert.ok(row.relrowsecurity && !row.member && !row.guest, row.relname);
  }
});

test("account isolation, concurrency, membership and credential lifecycle", async (t) => {
  const db = await sandbox();
  process.env.DATABASE_URL = db.connectionString;
  process.env.BETTER_AUTH_SECRET = db.secret;
  const server = createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = "http://127.0.0.1:" + server.address().port;
  t.after(async () => {
    server.close();
    await disconnect();
    await db.stop();
  });
  const password = "sample-passphrase-for-tests";
  const user = () => {
    let cookie = "",
      identity;
    return async (op, params = {}, expected = 200, site = origin) => {
      const r = await fetch(origin + "/api/cloud", {
        method: "POST",
        headers: { origin: site, cookie, "Content-Type": "application/json" },
        body: JSON.stringify({ op, identity, ...params }),
      });
      const data = await r.json();
      assert.equal(r.status, expected, op + " " + (data.error || r.status));
      if (r.headers.getSetCookie().length) {
        const cookies = r.headers.getSetCookie();
        cookie = cookies.map((x) => x.split(";")[0]).join("; ");
        if (op === "register")
          assert.ok(cookies.some((x) => x.includes("HttpOnly")));
      }
      if (data.user) identity = data.user.id;
      return data;
    };
  };
  const a = user(),
    b = user(),
    guest = user();
  await guest("save", {}, 401);
  await a(
    "register",
    { handle: "olivia", password },
    403,
    "https://other.invalid",
  );
  await a("register", { handle: "olivia", password }, 400);
  await a("register", { handle: "olivia", password, adult: true });
  const first = await a("status");
  assert.equal(first.user.handle, "olivia");
  const journal = { ...blank(), name: "Olivia", bio: "Private notes" };
  await a("save", { journal, version: 0 });
  await a("save", { journal, version: 0 }, 409);
  await a("save", { journal, version: 1 });
  await a("save", { journal, version: 1 }, 409);
  await b("register", { handle: "ben", password, adult: true });
  assert.equal((await b("status")).journal, undefined);
  await b("save", { journal, version: 2, identity: first.user.id }, 401);
  const { code } = await a("create", { name: "Readers" });
  const posted = await a("post", {
    body: "One book",
    code,
    name: "ben",
    note: "secret",
  });
  assert.equal(posted.posts[0].name, "olivia");
  await b("read", { code }, 403);
  const joined = await b("join", { code });
  assert.equal(joined.posts[0].note, undefined);
  assert.equal(joined.posts[0].mine, false);
  const id = joined.posts[0].id;
  await b("remove", { code, id }, 403);
  await a("remove", { code, id });
  await b("leave", { code });
  await b("read", { code }, 403);
  await a("logout");
  await a("read", { code }, 401);
  await a("login", { handle: "olivia", password: password + "incorrect" }, 401);
  await a("login", { handle: "olivia", password });
  assert.equal((await a("status")).journal.bio, journal.bio);
  await a("password", { password, next: password + "2" });
  await a("delete", { password: password + "2" });
  assert.equal((await a("status")).user, undefined);
});
