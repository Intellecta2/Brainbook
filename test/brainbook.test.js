import test from "node:test";
import assert from "node:assert/strict";
import { blank, report, dayKey, dueLogs, demo, done } from "../src/model.js";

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
