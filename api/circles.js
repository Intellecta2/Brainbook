import { createClient } from "@libsql/client";
import { randomBytes, createHash } from "node:crypto";

let connection;
const hash = (value) => createHash("sha256").update(value).digest("hex");
const fail = (status, message) => {
  throw Object.assign(new Error(message), { status });
};
function field(value, max) {
  if (typeof value !== "string" || !value.trim() || value.length > max)
    fail(400, "Check the length of your text.");
  return value.trim();
}
export async function database() {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url && (process.env.VERCEL || process.env.NODE_ENV === "production"))
    fail(
      503,
      "Circles need a connected database. Your journal is still available.",
    );
  if (!connection) {
    const db = createClient({
      url: url || "file:.data/brainbook.db",
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
    await db.batch(
      [
        "CREATE TABLE IF NOT EXISTS circles (id TEXT PRIMARY KEY, name TEXT NOT NULL)",
        "CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, circle TEXT NOT NULL, author TEXT NOT NULL, name TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL)",
        "CREATE INDEX IF NOT EXISTS circle_order ON messages (circle,id)",
      ],
      "write",
    );
    connection = db;
  }
  return connection;
}
export async function request(data, db) {
  const { op, code, identity } = data;
  if (op === "create") {
    const invite = randomBytes(18).toString("base64url");
    const name = field(data.name, 40);
    await db.execute({
      sql: "INSERT INTO circles VALUES (?,?)",
      args: [hash(invite), name],
    });
    return { code: invite, name, posts: [] };
  }
  if (typeof code !== "string" || !/^[\w-]{24}$/.test(code))
    fail(400, "Enter a 24-character invite code.");
  if (typeof identity !== "string" || !/^[\da-f-]{36}$/.test(identity))
    fail(400, "Invalid device.");
  const id = hash(code);
  const author = hash(identity + code);
  const room = (
    await db.execute({ sql: "SELECT name FROM circles WHERE id=?", args: [id] })
  ).rows[0];
  if (!room) fail(404, "Circle not found. Check your code.");
  if (op === "post") {
    const now = Date.now();
    const result = await db.execute({
      sql: "INSERT INTO messages(circle,author,name,body,created) SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM messages WHERE circle=? AND created>?)<30",
      args: [
        id,
        author,
        field(data.name, 36),
        field(data.body, 500),
        now,
        id,
        now - 60000,
      ],
    });
    if (!result.rowsAffected) fail(429, "Busy circle. Try again in a minute.");
  } else if (op === "remove") {
    const result = await db.execute({
      sql: "DELETE FROM messages WHERE id=? AND circle=? AND author=?",
      args: [Number(data.id), id, author],
    });
    if (!result.rowsAffected)
      fail(403, "You can only delete your own posts from this device.");
  } else if (op !== "read") fail(400, "Unknown action.");
  const posts = (
    await db.execute({
      sql: "SELECT id,name,body,created,author=? AS mine FROM messages WHERE circle=? ORDER BY id DESC LIMIT 25",
      args: [author, id],
    })
  ).rows;
  return { name: room.name, code, posts };
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Type", "application/json");
  try {
    if (req.method !== "POST") fail(405, "POST required.");
    if (
      !req.headers["content-type"]?.startsWith("application/json") ||
      req.headers["sec-fetch-site"] === "cross-site"
    )
      fail(403, "Only same-site JSON requests are accepted.");
    let data = req.body;
    if (!data) {
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 5000) fail(413, "Request too large.");
      }
      try {
        data = JSON.parse(raw);
      } catch {
        fail(400, "Invalid JSON.");
      }
    }
    if (!data || typeof data !== "object") fail(400, "Invalid request.");
    const result = await request(data, await database());
    res.end(JSON.stringify(result));
  } catch (e) {
    res.statusCode = e.status || 503;
    res.end(
      JSON.stringify({
        error: e.status
          ? e.message
          : "Circles are unavailable. Please try again later.",
      }),
    );
  }
}
