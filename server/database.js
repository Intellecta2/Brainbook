import pg from "pg";
import { betterAuth } from "better-auth";

// Generated against Better Auth 1.7.31, with database-backed rate limiting.
// Only initialize a new, dedicated Brainbook database. No destructive DDL.
const schema = `
create table "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" boolean not null, "image" text, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);
create table "session" ("id" text not null primary key, "expiresAt" timestamptz not null, "token" text not null unique, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade);
create table "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" timestamptz, "refreshTokenExpiresAt" timestamptz, "scope" text, "password" text, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz not null);
create table "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" timestamptz default CURRENT_TIMESTAMP not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);
create table "rateLimit" ("id" text not null primary key, "key" text not null unique, "count" integer not null, "lastRequest" bigint not null);
create index "session_userId_idx" on "session" ("userId");
create index "account_userId_idx" on "account" ("userId");
create index "verification_identifier_idx" on "verification" ("identifier");
create table bb_journals (
 owner text primary key references "user" on delete cascade,
 version integer not null, journal jsonb not null
);
create table bb_rooms (code text primary key, name text not null);
create table bb_members (
 owner text references "user" on delete cascade,
 code text references bb_rooms on delete cascade, primary key(owner,code)
);
create table bb_posts (
 id uuid primary key, code text references bb_rooms on delete cascade,
 author text not null references "user" on delete cascade,
 body text not null, created bigint not null
);
create index bb_posts_by_room on bb_posts(code,created desc);
`;

// Neon Data API roles can inherit public-schema grants. Only the app's
// database owner should touch these tables; clients use /api/cloud.
const restrictTables = `
do $brainbook$
declare
  tbl text;
  api_role text;
begin
  foreach tbl in array array['user','session','account','verification','rateLimit',
                             'bb_journals','bb_rooms','bb_members','bb_posts'] loop
    execute format('alter table public.%I enable row level security', tbl);
    execute format('revoke all on table public.%I from public', tbl);
    for api_role in select rolname from pg_roles where rolname in ('anonymous','authenticated') loop
      execute format('revoke all on table public.%I from %I', tbl, api_role);
    end loop;
  end loop;
end
$brainbook$;
`;

export async function connect(connectionString, secret, origin) {
  // Keep certificate and hostname checks explicit across pg major versions.
  // The loopback-only development and test databases do not use TLS.
  if (new URL(origin).protocol === "https:") {
    const dbUrl = new URL(connectionString);
    dbUrl.searchParams.set("sslmode", "verify-full");
    connectionString = dbUrl.href;
  }
  const pool = new pg.Pool({
    connectionString,
    max: 4,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 15000,
  });
  pool.on("error", () => console.error("Postgres connection interrupted"));
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("select pg_advisory_xact_lock(8027102)");
    const { rows } = await client.query(
      "select relrowsecurity from pg_class where oid = to_regclass('public.bb_journals')",
    );
    if (!rows.length) await client.query(schema);
    if (!rows[0]?.relrowsecurity) await client.query(restrictTables);
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
  const auth = betterAuth({
    appName: "Brainbook",
    baseURL: origin,
    secret,
    database: pool,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    user: { deleteUser: { enabled: true } },
    rateLimit: { enabled: true, storage: "database", window: 60, max: 75 },
    advanced: {
      cookiePrefix: "brainbook",
      ipAddress: { ipAddressHeaders: ["x-real-ip"] },
    },
    logger: { disabled: true },
  });
  return { pool, auth, origin };
}
