import express from "express";
import cors from "cors";
import { authRoutes } from "./routes/authRoutes.js";
import { projectRoutes } from "./routes/projectRoutes.js";
import { fileRoutes } from "./routes/fileRoutes.js";
import { inviteRoutes } from "./routes/inviteRoutes.js";
import { driveRoutes } from "./routes/driveRoutes.js";

function parseAllowedOrigins(): Set<string> {
  const defaults = ["http://localhost:5173", "http://127.0.0.1:5173"];
  const fromEnv = (process.env.CLIENT_URL ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return new Set([...defaults, ...fromEnv]);
}

export function createApp(): express.Application {
  const app = express();
  const allowedOrigins = parseAllowedOrigins();

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: "10mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "collab-graphics-editor-api" });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/projects", projectRoutes);
  app.use("/api/files", fileRoutes);
  app.use("/api/invites", inviteRoutes);
  app.use("/api/drive", driveRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return app;
}
