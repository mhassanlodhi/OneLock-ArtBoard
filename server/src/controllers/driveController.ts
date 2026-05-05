import type { Request, Response } from "express";
import { OAuth2Client } from "google-auth-library";
import type { AuthedRequest } from "../middlewares/authRequired.js";
import { User } from "../models/User.js";
import { signDriveOAuthState, verifyDriveOAuthState } from "../utils/jwt.js";
import { HttpError, sendError } from "../utils/httpError.js";

const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";

function driveClientConfig(): { clientId: string; clientSecret: string; redirectUri: string } {
  const clientId =
    process.env.GOOGLE_DRIVE_CLIENT_ID?.trim() || process.env.GOOGLE_CLIENT_ID?.trim() || "";
  const clientSecret =
    process.env.GOOGLE_DRIVE_CLIENT_SECRET?.trim() || process.env.GOOGLE_CLIENT_SECRET?.trim() || "";
  const redirectUri = process.env.GOOGLE_DRIVE_REDIRECT_URI?.trim() || "";
  if (!clientId || !clientSecret || !redirectUri) {
    throw new HttpError(
      503,
      "Google Drive OAuth is not configured. Set GOOGLE_DRIVE_CLIENT_ID, GOOGLE_DRIVE_CLIENT_SECRET, and GOOGLE_DRIVE_REDIRECT_URI (or reuse GOOGLE_CLIENT_* for the same OAuth client)."
    );
  }
  return { clientId, clientSecret, redirectUri };
}

function browserBaseUrl(): string {
  const raw = process.env.CLIENT_URL ?? "http://localhost:5173";
  return raw.split(",")[0].trim();
}

export async function driveStatus(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const user = await User.findById(req.userId).select("+googleDriveRefreshToken").lean();
    const connected = !!(user && user.googleDriveRefreshToken);
    res.json({ connected });
  } catch (err) {
    sendError(res, err);
  }
}

export async function driveOAuthUrl(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const { clientId, clientSecret, redirectUri } = driveClientConfig();
    const oauth = new OAuth2Client(clientId, clientSecret, redirectUri);
    const state = signDriveOAuthState(req.userId!);
    const url = oauth.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: [DRIVE_SCOPE],
      state,
    });
    res.json({ url });
  } catch (err) {
    sendError(res, err);
  }
}

export async function driveOAuthCallback(req: Request, res: Response): Promise<void> {
  const base = browserBaseUrl();
  const fail = (msg: string) => res.redirect(`${base}/settings?drive=error&reason=${encodeURIComponent(msg)}`);
  const ok = () => res.redirect(`${base}/settings?drive=connected`);

  try {
    const code = typeof req.query.code === "string" ? req.query.code : "";
    const state = typeof req.query.state === "string" ? req.query.state : "";
    if (!code || !state) {
      fail("missing_code_or_state");
      return;
    }
    const { sub: userId } = verifyDriveOAuthState(state);
    const { clientId, clientSecret, redirectUri } = driveClientConfig();
    const oauth = new OAuth2Client(clientId, clientSecret, redirectUri);
    const { tokens } = await oauth.getToken(code);
    if (tokens.refresh_token) {
      await User.findByIdAndUpdate(userId, {
        $set: { googleDriveRefreshToken: tokens.refresh_token },
      });
    } else {
      const existing = await User.findById(userId).select("+googleDriveRefreshToken").lean();
      if (!existing?.googleDriveRefreshToken) {
        fail("no_refresh_token_try_again_with_consent");
        return;
      }
    }
    ok();
  } catch (e) {
    console.error(e);
    fail("oauth_failed");
  }
}

export async function driveDisconnect(req: AuthedRequest, res: Response): Promise<void> {
  try {
    await User.findByIdAndUpdate(req.userId, {
      $set: { googleDriveRefreshToken: null },
    });
    res.json({ ok: true });
  } catch (err) {
    sendError(res, err);
  }
}
