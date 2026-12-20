# Brainbook · The Growth Network

Brainbook connects something you saw or did with something you want to remember or try next. It is a responsive, local-first pilot for adult learners, with optional shared check-ins. The old investor presentation is preserved at [vision.html](public/vision.html). Previous standalone pages retain their original URLs.

## Run it

Use Node 22.18+ and npm. Run `npm ci`, then `npm run dev`. Vite prints a loopback URL. Run `npm test` for the Node tests, `npm run build` for the production frontend. The local development server includes the API at `/api/circles`.

1. Explore the clearly labelled demo profile. Its people, activity, reactions, artwork and comments are illustrative. No messages reach real people in the demo.
2. Use **Start yours** or Settings to make a blank personal profile on this browser. Set a rolling seven-day target. You can switch back to the demo in Settings.
3. Start a journey from Discover, set the number of steps you want to take and log an activity after doing it. One linked entry is one step. Counts and time are self-reported. The focus timer does not save activity automatically.
4. Log a private thought. From the next local day, use Recall practice in Progress to write what you remember before comparing notes. A saved answer counts as revisited, not correct. Weekly reviews are keyed by end date.
5. Create a circle in your personal space. Send its code to a trusted friend privately. In another browser on the same server, start a profile and join with the code. A check-in is separate from your journal. Review the draft before sharing. Use refresh to read new posts, and **Try this** to turn a friend's check-in into a journey.

## Data boundaries

- Profile, log, goals, saved ideas, demo, timer and weekly reviews use localStorage on this origin. No account, analytics, background tracking or cloud sync. This is not an encrypted vault. People with the same browser profile can see it. Export JSON from Settings before changing devices or clearing data. Export does not include device credentials, codes or shared posts. No automatic restore. Avoid editing from multiple tabs.
- The local circle API uses SQLite in `.data/`. Only deliberately shared text, the chosen display name, time, circle name and identifiers are persisted there. Codes are bearer invitations, not identity verification. The server stores a digest of the invite and a per-circle digest of a random device identifier. Anyone with the code can read or post using any name. A post can be removed from the authoring browser. Leaving forgets the code locally and does not revoke it or erase posts. The API shows the most recent 25 posts. Do not post sensitive information.
- Keep the pilot small and adult-only. Before public release add authenticated accounts, expiring invites and revocation, moderation and reporting, abuse limits on creation and reads, a clear retention policy and deletion/recovery flows for older posts and lost devices. Use separate origins for untrusted legacy scripts before handling sensitive journals. Do not expose the development server to the internet.

## Hosting

Build with Vite, publish `dist/`, and run the Node function in `api/circles.js` on the same origin. For Vercel use the Vite preset, build command `npm run build`, output `dist`. Configure **server-only** environments `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` for a separate libSQL database per environment. The application creates its tables on first use. Never prefix those values with VITE_. Restart/redeploy after configuration. No paid resources are provisioned by this repository.

Without a configured database on Vercel, the personal app still works. The API fails closed with an unavailable message. Static hosting alone cannot operate shared circles. Test the two-browser flow on a private preview before inviting users. The preview and production origins have separate local journals.

## Product notes

- [Competitive research and pilot](docs/research.html)
- [Asset provenance and prompts](docs/art.md)
- [Original pitch](public/vision.html)

The photos and portraits are generated examples. Inter and Lucide come from npm packages. No remote image or analytics service is required by the new UI.
