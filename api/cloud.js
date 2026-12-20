import { randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { connect } from "../server/database.js";

const id = z.string().max(80);
const cat = z.string().max(48);
const text = (length) => z.string().trim().min(1).max(length);
const journal = z.object({
  name: text(30),
  bio: z.string().max(150),
  goal: z.int().min(1).max(10080),
  avatar: z.int().min(-1).max(8),
  stars: z.array(id),
  hidden: z.array(id),
  likes: z.array(id),
  comments: z.record(id, z.array(z.string().max(250))),
  reviews: z.record(
    z.iso.date(),
    z.object({ thought: text(700), next: text(180) }),
  ),
  journeys: z.array(
    z.object({
      id,
      title: text(80),
      cat,
      next: z.string().max(250),
      target: z.int().min(1).max(10000),
      source: id.optional(),
      paused: z.boolean().optional(),
    }),
  ),
  logs: z.array(
    z.object({
      id,
      title: text(120),
      cat,
      genre: z.string().max(36).optional(),
      note: z.string().max(1200),
      date: z.iso.date(),
      minutes: z.int().min(0).max(1440),
      journey: id.optional(),
      source: id.optional(),
      recall: z.string().max(1200).optional(),
    }),
  ),
});
function check(
  condition,
  status = 400,
  message = "Check the values and try again.",
) {
  if (!condition) throw Object.assign(Error(message), { status });
}
function parse(schema, input) {
  const r = schema.safeParse(input);
  check(r.success);
  return r.data;
}
async function credentials({ auth, origin }, headers, input, res) {
  const op = input.op;
  let body = {},
    path;
  if (op === "register" || op === "login") {
    const handle = parse(
      z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z][a-z0-9_]{2,23}$/),
      input.handle,
    );
    const password = parse(z.string().min(12).max(128), input.password);
    // The user-facing credential is a handle. Never collect or send mail.
    body = { email: handle + "@members.brainbook.invalid", password };
    if (op === "register") {
      check(
        input.adult === true,
        400,
        "Registration is only available to adults.",
      );
      body.name = handle;
    }
    path = op === "register" ? "sign-up/email" : "sign-in/email";
  } else if (op === "password") {
    path = "change-password";
    body = {
      currentPassword: parse(z.string().max(128), input.password),
      newPassword: parse(z.string().min(12).max(128), input.next),
      revokeOtherSessions: true,
    };
  } else if (op === "delete") {
    path = "delete-user";
    body = { password: parse(z.string().min(12).max(128), input.password) };
  } else {
    path = "sign-out";
  }
  const response = await auth.handler(
    new Request(origin + "/api/auth/" + path, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
  );
  check(
    response.status !== 429,
    429,
    "Too many attempts. Wait a minute and retry.",
  );
  check(
    response.ok,
    response.status,
    op === "register"
      ? "Can’t register. Try a different username."
      : "Check your username and password and try again.",
  );
  const cookies = response.headers.getSetCookie();
  if (cookies.length) res.setHeader("Set-Cookie", cookies);
  return { ok: true };
}

async function circles(pool, account, input) {
  const { id: owner } = account;
  const { op } = input;
  let code = input.code;
  if (op === "create") {
    const name = parse(text(40), input.name);
    code = randomBytes(16).toString("hex");
    await pool.query(
      "with r as (insert into bb_rooms values ($1,$2) returning code) insert into bb_members select $3,code from r",
      [code, name, owner],
    );
  } else {
    check(
      typeof code === "string" && /^[a-f0-9]{32}$/.test(code),
      400,
      "Check the invitation code.",
    );
    if (op === "join")
      await pool.query(
        "insert into bb_members select $1,code from bb_rooms where code=$2 on conflict do nothing",
        [owner, code],
      );
  }
  const {
    rows: [room],
  } = await pool.query(
    "select r.name,r.code from bb_rooms r join bb_members m using(code) where m.owner=$1 and r.code=$2",
    [owner, code],
  );
  check(room, 403, "Join with a valid invitation first.");
  if (op === "leave") {
    await pool.query("delete from bb_members where owner=$1 and code=$2", [
      owner,
      code,
    ]);
    return { ok: true };
  }
  if (op === "post") {
    await pool.query("insert into bb_posts values($1,$2,$3,$4,$5)", [
      randomUUID(),
      code,
      owner,
      parse(text(500), input.body),
      Date.now(),
    ]);
  } else if (op === "remove") {
    const r = await pool.query(
      "delete from bb_posts where author=$1 and code=$2 and id=$3",
      [owner, code, parse(z.uuid(), input.id)],
    );
    check(r.rowCount, 403, "You can only delete your own check-ins.");
  }
  const { rows: posts } = await pool.query(
    'select p.id,p.created,p.body,u.name,p.author=$1 as mine from bb_posts p join "user" u on u.id=p.author where code=$2 order by created desc limit 25',
    [owner, code],
  );
  return { ...room, posts };
}
async function dispatch(service, req, res, input) {
  const { origin, pool, auth } = service;
  const headers = new Headers({
    "Content-Type": "application/json",
    origin,
    cookie: req.headers.cookie || "",
    "user-agent": req.headers["user-agent"] || "",
    "x-real-ip": process.env.VERCEL
      ? req.headers["x-real-ip"] || "127.0.0.1"
      : "127.0.0.1",
  });
  const { op } = input;
  if (op === "register" || op === "login")
    return credentials(service, headers, input, res);
  const session = await auth.api.getSession({
    headers,
    query: { disableRefresh: true },
  });
  if (!session && op === "status") return { enabled: true };
  check(session, 401, "Your session ended. Sign in again.");
  const user = { id: session.user.id, handle: session.user.name };
  if (op === "status") {
    const {
      rows: [saved],
    } = await pool.query(
      "select journal,version from bb_journals where owner=$1",
      [user.id],
    );
    const { rows: rooms } = await pool.query(
      "select r.code,r.name from bb_rooms r join bb_members m using(code) where m.owner=$1 order by r.name",
      [user.id],
    );
    return { enabled: true, user, version: 0, rooms, ...saved };
  }
  check(
    input.identity === user.id,
    401,
    "Your account changed. Reload before making edits.",
  );
  if (["logout", "password", "delete"].includes(op))
    return credentials(service, headers, input, res);
  if (op === "save") {
    const version = parse(z.int().nonnegative(), input.version);
    const data = parse(journal, input.journal);
    const {
      rows: [row],
    } = await pool.query(
      version === 0
        ? "insert into bb_journals values ($1,1,$2) on conflict do nothing returning version"
        : "update bb_journals set journal=$2,version=version+1 where owner=$1 and version=$3 returning version",
      version === 0 ? [user.id, data] : [user.id, data, version],
    );
    check(
      row,
      409,
      "Newer changes are already saved. Export this copy, then reload to see them.",
    );
    return row;
  }
  check(["join", "read", "create", "leave", "post", "remove"].includes(op));
  // A small fixed window per account, including failed invitation attempts.
  const {
    rows: [limit],
  } = await pool.query(
    'insert into "rateLimit" (id,key,count,"lastRequest") values ($1,$1,1,$2) on conflict (key) do update set count=case when "rateLimit"."lastRequest"<$2::bigint-60000 then 1 else "rateLimit".count+1 end, "lastRequest"=case when "rateLimit"."lastRequest"<$2::bigint-60000 then $2 else "rateLimit"."lastRequest" end returning count',
    ["bb:" + user.id + ":" + op, Date.now()],
  );
  check(
    limit.count <= (op === "read" ? 100 : op === "create" ? 5 : 20),
    429,
    "Please try again in one minute.",
  );
  return circles(pool, user, input);
}

async function readBody(req) {
  const limit = 2000000;
  check(
    !req.headers["content-length"] ||
      Number(req.headers["content-length"]) <= limit,
    413,
    "Journal too large. Export it before editing.",
  );
  if (req.body !== undefined)
    return typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    check(size <= limit, 413);
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString());
}

let boot;
export async function disconnect() {
  if (boot) await (await boot).pool.end();
  boot = null;
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Type", "application/json");
  res.setHeader("X-Content-Type-Options", "nosniff");
  try {
    check(req.method === "POST", 405);
    const host = req.headers.host;
    const local =
      !process.env.VERCEL && /^(localhost|127\.0\.0\.1):\d+$/.test(host);
    const preview =
      process.env.VERCEL_ENV === "preview" &&
      [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].includes(host);
    const origin = local
      ? "http://" + host
      : preview
        ? "https://" + host
        : "https://brainbook-o.vercel.app";
    check(
      req.headers.origin === origin && host === new URL(origin).host,
      403,
      "Open Brainbook on its official website.",
    );
    check(
      req.headers["content-type"]?.split(";")[0] === "application/json",
      415,
    );
    const input = await readBody(req);
    check(input && typeof input.op === "string");
    const url = process.env.DATABASE_URL;
    const secret = process.env.BETTER_AUTH_SECRET;
    if (preview || !url || !secret || secret.length < 32) {
      check(input.op === "status", 503, "Accounts are not connected yet.");
      return res.end(JSON.stringify({ enabled: false }));
    }
    if (!boot)
      boot = connect(url, secret, origin).catch((e) => {
        boot = null;
        throw e;
      });
    const service = await boot;
    check(service.origin === origin, 403);
    const result = await dispatch(service, req, res, input);
    res.end(JSON.stringify(result));
  } catch (e) {
    if (e instanceof SyntaxError) {
      res.statusCode = 400;
      return res.end(JSON.stringify({ error: "Invalid request." }));
    }
    const known =
      Number.isInteger(e.status) && e.status >= 400 && e.status < 500;
    res.statusCode = known ? e.status : 503;
    if (!known) console.error("Brainbook service unavailable", e.name);
    res.end(
      JSON.stringify({
        error: known ? e.message : "Could not reach the cloud. Try again soon.",
      }),
    );
  }
}
