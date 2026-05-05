import { Router } from "express";
import { authRequired } from "../middlewares/authRequired.js";
import {
  driveOAuthCallback,
  driveOAuthUrl,
  driveStatus,
  driveDisconnect,
} from "../controllers/driveController.js";

const r = Router();

r.get("/oauth/callback", driveOAuthCallback);

r.use(authRequired);
r.get("/status", driveStatus);
r.post("/oauth/url", driveOAuthUrl);
r.delete("/disconnect", driveDisconnect);

export const driveRoutes = r;
