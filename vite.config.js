import { defineConfig } from "vite";
import { mkdirSync } from "node:fs";

function localApi(server) {
  mkdirSync(".data", { recursive: true });
  server.middlewares.use("/api/circles", async (req, res) => {
    const { default: handler } = await import("./api/circles.js");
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
      name: "local-circles",
      configureServer: localApi,
      configurePreviewServer: localApi,
    },
  ],
});
