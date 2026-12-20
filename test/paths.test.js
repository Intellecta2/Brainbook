import test from "node:test";
import assert from "node:assert/strict";
import { dailyIdea, ideas, categories } from "../src/model.js";
import { tracks } from "../src/library.js";
test("all requested skills, extra paths and legacy bookmarks have usable activities", () => {
  assert.equal(tracks.length, 13);
  assert.deepEqual(
    tracks.slice(0, 6).map((t) => t.activities.length),
    [9, 8, 8, 8, 8, 8],
  );
  assert.equal(new Set(ideas.map((a) => a.id)).size, 85);
  for (const item of ideas) {
    assert.ok(categories.includes(item.cat));
    assert.ok(item.text && item.title && item.question && item.minutes > 0);
  }
  assert.ok(ideas.some((i) => i.id === "idea0"));
});
test("daily practice rotates through the catalog and skips tried activities", () => {
  const pool = new Set();
  for (let i = 0; i < ideas.length; i++) {
    const date = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    const item = dailyIdea(date, []);
    pool.add(item.id);
    assert.notEqual(dailyIdea(date, [{ source: item.id }]).id, item.id);
  }
  assert.equal(pool.size, ideas.length);
});
