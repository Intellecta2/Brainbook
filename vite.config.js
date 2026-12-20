import { defineConfig } from "vite";
import { sandbox } from "./server/local.js";

async function localApi(server) {
  if (process.env.BB_LOCAL === "1") {
    const db = await sandbox(".data/postgres");
    process.env.DATABASE_URL = db.connectionString;
    process.env.BETTER_AUTH_SECRET = db.secret;
    server.httpServer.once("close", () => db.stop());
  }
  server.middlewares.use("/api/cloud", async (req, res) => {
    const { default: handler } = await import("./api/cloud.js");
    await handler(req, res);
  });
}

export default defineConfig({
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "**/.data/**",
        "**/*.db*",
      ],
    },
  },
  plugins: [
    {
      name: "local-cloud",
      configureServer: localApi,
      configurePreviewServer: localApi,
    },
  ],
});
