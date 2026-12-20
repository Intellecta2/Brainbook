# Brainbook · The Growth Network

A small practice, a private record of real activity, and optional accountability with trusted friends. This is an adult pilot. No infinite feed, advertising SDK, or engagement score.

## Local setup

Node 22.18+ and npm: `npm ci`, `npm test`, `npm run build`.

- `npm run dev` starts Vite on loopback in guest mode when there are no database credentials.
- `BB_LOCAL=1 npm run dev` starts a local-only test Postgres (PGlite) in .data/postgres with an ephemeral signing key. Use the printed 127.0.0.1 URL consistently. Restarting requires a fresh login. Do not expose this server to a network; use synthetic test data only.
- The integration test uses a new disposable Postgres instance on loopback. It exercises the real HTTP route with separate cookie jars, auth, data isolation, conflicting writes and invitation-based circles.

## Production on Vercel

This repo builds with Vite and a same-origin Node function at /api/cloud. The allowed production origin is https://brainbook-o.vercel.app. Vercel Git previews use guest mode. Change the origin allowlist before switching domains.

1. Connect an **empty dedicated PostgreSQL database** via Vercel Storage (e.g. Neon) and set its pooled TLS connection string as DATABASE_URL, Production only. The database role must have permission to create tables. Never point this at another application’s database.
2. Set BETTER_AUTH_SECRET to a unique high-entropy server secret (at least 32 bytes; use a password manager or secure random generator) in Production only. Never use a VITE_ prefix for either variable. Never put secrets in source control. Changing the secret invalidates sessions.
3. Redeploy main after changing variables. A POST to /api/cloud with same-site Origin, JSON content type and body {"op":"status"} returns {"enabled":true} for signed-out visitors when ready. The first request initializes a versioned journal store and Better Auth tables inside an advisory-locked transaction. Review future Better Auth schema changes manually before upgrading. Missing configuration leaves device mode available. Never interpret the working frontend as proof of a working cloud.
4. Before inviting anyone, test a new account in two browsers. Save a private exercise and reload, sign in on the second browser and check its count. Invite a different user to a circle, share a deliberate check-in, and confirm private notes are absent. Export your journal under Settings.

## Using Brainbook

- Demo content stays on the device. Start yours creates a personal space. Creating a cloud account never uploads an existing guest journal automatically. Before making a first cloud edit, use the account menu to copy your personal device journal. Only import your own data.
- Discover has 13 paths, a rotating daily suggestion, search, short-session and untried filters. Launch an activity, do it and log it; or turn it into a journey. Progress is based on self-reported activity, not page views or a test of competence. Reflections return for recall from the next local day. Weekly reviews use your local dates.
- Auth uses a username, not a deliverable email. The internal identifier uses the reserved .invalid domain. Change password, sign out and delete account are in the account menu. There is no mail recovery. Use a password manager.
- Account data loads on sign-in and refresh, then saves on each edit. A version check rejects stale writes. Retry a failed save or export a conflicting copy before reloading. The journal request limit is 2 MB. The focus timer is not synced. For details see [privacy](public/privacy.html).
- Only members can read and post to a shared circle. Codes are reusable invitations. Share only with trusted people. Leave to remove membership, not historical posts. Visible posts can be removed by their author. The last 25 are displayed. Deleting the account removes its posts as well. Legacy unauthenticated SQLite circles are not imported. Local database files are ignored by Git.

Keep the initial rollout small. Add code rotation, moderation/reporting, retention and backup controls, password recovery and support before broader rollout. Do not open registration to children without appropriate safeguards. The original static pages are sandboxed separately via Vercel headers.

## Learning design

The first six tracks implement all 49 requested skills. Seven more add digital life, enterprise, sustainability, languages, creative practice, experimentation and play. They’re original practice prompts, not financial, legal or health recommendations. The [OECD Learning Compass](https://www.oecd.org/en/data/tools/oecd-learning-compass-2030.html) informed agency and reflection. The European Commission’s [LifeComp](https://joint-research-centre.ec.europa.eu/scientific-activities/key-competences-lifelong-learning/lifecomp_en), [DigComp](https://joint-research-centre.ec.europa.eu/scientific-activities/key-competences-lifelong-learning/digital-competence-framework-digcomp/digcomp-30_en) and [GreenComp](https://joint-research-centre.ec.europa.eu/scientific-activities/key-competences-lifelong-learning/greencomp-european-sustainability-competence-framework/greencomp-conceptual-reference-model_en) informed topic selection. No endorsement or validated assessment is implied.

## Product notes

- [Competitive research and pilot](docs/research.html)
- [Asset provenance and prompts](docs/art.md)
- [Original pitch](public/vision.html)

The photos and portraits are generated examples. Inter and Lucide come from npm packages. No remote image or analytics service is required by the new UI.
