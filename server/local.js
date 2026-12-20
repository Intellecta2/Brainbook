// Development and integration tests only. Never imported by an API function.
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { randomBytes } from "node:crypto";

export async function sandbox(path) {
  const db = await PGlite.create(path);
  const server = new PGLiteSocketServer({
    db,
    host: "127.0.0.1",
    port: 0,
    maxConnections: 6,
  });
  await server.start();
  return {
    connectionString:
      "postgres://postgres@" + server.getServerConn() + "/postgres",
    secret: randomBytes(48).toString("hex"),
    async stop() {
      await server.stop();
      await db.close();
    },
  };
}
