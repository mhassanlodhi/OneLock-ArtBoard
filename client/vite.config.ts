import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  const rootDir = path.resolve(__dirname, "..");
  const rootEnv = loadEnv(mode, rootDir, "");
  let apiPort = rootEnv.SERVER_PORT?.trim() || "5050";
  // macOS AirPlay Receiver often listens on 5000 and responds 403 to HTTP — avoid proxying there in dev.
  if (apiPort === "5000" && os.platform() === "darwin") {
    console.warn(
      "\n\x1b[33m[vite]\x1b[0m SERVER_PORT=5000 conflicts with macOS AirPlay on port 5000 (403 on /api). " +
        "Proxying to \x1b[1m5050\x1b[0m instead. Set SERVER_PORT=5050 in the repo root `.env` and restart the API on that port.\n"
    );
    apiPort = "5050";
  }
  const target = process.env.VITE_PROXY_TARGET || `http://127.0.0.1:${apiPort}`;

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        "/api": {
          target,
          changeOrigin: true,
        },
        "/socket.io": {
          target,
          ws: true,
          changeOrigin: true,
        },
      },
    },
  };
});
