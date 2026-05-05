import dotenv from "dotenv";
import os from "node:os";
import http from "http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Server } from "socket.io";
import { createApp } from "./app.js";
import { connectDb } from "./config/db.js";
import { registerSockets } from "./sockets/registerSockets.js";
import { setIo } from "./realtime/hub.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load env from repo root to avoid workspace cwd differences.
dotenv.config({ path: path.resolve(__dirname, "../../.env") });
// Also allow a server-local .env override if present.
dotenv.config();

/** Default 5050: macOS often uses 5000 for AirPlay Receiver, which can return 403 to HTTP. */
const PORT = Number(process.env.SERVER_PORT ?? 5050);
const MONGODB_URI = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/collab_graphics_editor";
const socketCorsOrigins = [
  ...new Set([
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    ...(process.env.CLIENT_URL?.split(",").map((s) => s.trim()).filter(Boolean) ?? []),
  ]),
];

async function main(): Promise<void> {
  await connectDb(MONGODB_URI);
  const app = createApp();
  const httpServer = http.createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: socketCorsOrigins,
      credentials: true,
    },
  });
  setIo(io);
  registerSockets(io);
  if (PORT === 5000 && os.platform() === "darwin") {
    console.warn(
      "\n\x1b[33m[server]\x1b[0m Port 5000 on macOS is often used by AirPlay Receiver and returns \x1b[1m403\x1b[0m to HTTP clients. " +
        "Set SERVER_PORT=5050 in .env (see .env.example).\n"
    );
  }
  httpServer.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
