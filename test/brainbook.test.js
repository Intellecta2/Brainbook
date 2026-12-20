import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { blank, report, dayKey, dueLogs, demo, done } from "../src/model.js";
import { database, request } from "../api/circles.js";

test("fresh journals are independent of sample progress", () => {
  const a = blank(),
    b = demo();
  assert.equal(a.logs.length, 0);
  assert.equal(done(b.logs, "reading"), 6);
  assert.equal(report(b.logs).minutes, 380);
});
test("rolling weeks respect local dates, including a year boundary", () => {
  const base = new Date(2026, 0, 2, 0, 4);
  const logs = [0, -6, -7, -13, -14, 1].map((offset) => ({
    date: dayKey(offset, base),
    minutes: 15,
  }));
  const now = report(logs, 0, base);
  assert.equal(now.days[0].date, "2025-12-27");
  assert.equal(now.minutes, 30);
  assert.equal(now.active, 2);
  assert.equal(report(logs, -1, base).minutes, 30);
});
test("recall only prompts for earlier reflections that have not been revisited", () => {
  const item = { note: "A detail", date: dayKey(-1) };
  assert.deepEqual(
    dueLogs([
      item,
      { ...item, date: dayKey() },
      { ...item, note: "" },
      { ...item, recall: "Recall" },
    ]),
    [item],
  );
});
test("circle membership by invitation, scoped posts, validation and deletion", async (t) => {
  process.env.TURSO_DATABASE_URL = "file::memory:";
  delete process.env.TURSO_AUTH_TOKEN;
  const db = await database();
  t.after(() => db.close());
  const send = (data) => request(data, db);
  const first = await send({ op: "create", name: "Reading" });
  const second = await send({ op: "create", name: "Sketching" });
  const reader = { code: first.code, identity: randomUUID(), op: "read" };
  const friend = { ...reader, identity: randomUUID() };
  const post = await send({
    ...reader,
    op: "post",
    name: "Alex",
    body: "One chapter finished",
    note: "Never send me",
    minutes: 23,
  });
  assert.equal(post.posts[0].mine, 1);
  const other = await send(friend);
  assert.equal(other.posts[0].body, "One chapter finished");
  assert.equal(other.posts[0].mine, 0);
  assert.equal(other.posts[0].note, undefined);
  assert.equal(other.posts[0].minutes, undefined);
  assert.equal(other.posts[0].author, undefined);
  assert.equal((await send({ ...friend, code: second.code })).posts.length, 0);
  const id = other.posts[0].id;
  await assert.rejects(send({ ...friend, op: "remove", id }), { status: 403 });
  await assert.rejects(send({ ...friend, code: "wrong" }), { status: 400 });
  await assert.rejects(
    send({ ...friend, op: "post", name: "User", body: "   " }),
    { status: 400 },
  );
  await assert.rejects(
    send({ ...friend, op: "post", name: "User", body: "a".repeat(501) }),
    { status: 400 },
  );
  assert.equal((await send({ ...reader, op: "remove", id })).posts.length, 0);
});
