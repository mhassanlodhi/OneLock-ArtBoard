import { ZodError } from "zod";

export class HttpError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
    this.name = "HttpError";
  }
}

function isMongoUnavailable(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const name = (err as { name?: string }).name;
  if (name === "MongooseServerSelectionError" || name === "MongoServerSelectionError") return true;
  const msg = String((err as { message?: string }).message ?? "");
  return msg.includes("ECONNREFUSED") && msg.includes("27017");
}

export function sendError(res: import("express").Response, err: unknown): void {
  if (err instanceof ZodError) {
    res.status(400).json({ error: "Validation error", details: err.flatten() });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, details: err.details });
    return;
  }
  if (isMongoUnavailable(err)) {
    res.status(503).json({
      error: "Database unavailable. Start MongoDB on port 27017 (e.g. docker compose up -d from the project root).",
    });
    return;
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
}
