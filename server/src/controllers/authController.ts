import type { Response } from "express";
import bcrypt from "bcrypt";
import { OAuth2Client } from "google-auth-library";
import { z } from "zod";
import type { AuthedRequest } from "../middlewares/authRequired.js";
import { User } from "../models/User.js";
import { signToken } from "../utils/jwt.js";
import { HttpError, sendError } from "../utils/httpError.js";

const signupSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email(),
  password: z.string().min(6).max(128),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const googleSchema = z.object({
  idToken: z.string().min(10),
});

export async function signup(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const body = signupSchema.parse(req.body);
    const existing = await User.findOne({ email: body.email });
    if (existing) throw new HttpError(409, "Email already registered");
    const passwordHash = await bcrypt.hash(body.password, 10);
    const user = await User.create({
      name: body.name,
      email: body.email,
      passwordHash,
      authProvider: "local",
      googleId: null,
      avatar: null,
    });
    const token = signToken(String(user._id));
    res.status(201).json({
      token,
      user: { id: String(user._id), name: user.name, email: user.email, avatar: user.avatar },
    });
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && (err as { code: unknown }).code === 11000) {
      sendError(res, new HttpError(409, "Email already registered"));
      return;
    }
    sendError(res, err);
  }
}

export async function login(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const body = loginSchema.parse(req.body);
    const user = await User.findOne({ email: body.email });
    if (!user || !user.passwordHash) throw new HttpError(401, "Invalid credentials");
    const ok = await bcrypt.compare(body.password, user.passwordHash);
    if (!ok) throw new HttpError(401, "Invalid credentials");
    const token = signToken(String(user._id));
    res.json({
      token,
      user: { id: String(user._id), name: user.name, email: user.email, avatar: user.avatar },
    });
  } catch (err) {
    sendError(res, err);
  }
}

export async function googleAuth(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      throw new HttpError(503, "Google Sign-In is not configured (set GOOGLE_CLIENT_ID)");
    }
    const body = googleSchema.parse(req.body);
    const client = new OAuth2Client(clientId);
    const ticket = await client.verifyIdToken({
      idToken: body.idToken,
      audience: clientId,
    });
    const payload = ticket.getPayload();
    if (!payload?.email) throw new HttpError(400, "Invalid Google token");

    const email = payload.email.toLowerCase();
    const googleId = payload.sub;
    let user = await User.findOne({ $or: [{ googleId }, { email }] });

    if (!user) {
      user = await User.create({
        name: payload.name ?? email.split("@")[0] ?? "User",
        email,
        passwordHash: null,
        authProvider: "google",
        googleId,
        avatar: payload.picture ?? null,
      });
    } else {
      if (!user.googleId) {
        user.googleId = googleId;
      }
      if (user.authProvider === "local" && !user.passwordHash) {
        user.authProvider = "google";
      }
      user.avatar = user.avatar ?? payload.picture ?? null;
      await user.save();
    }

    const token = signToken(String(user._id));
    res.json({
      token,
      user: { id: String(user._id), name: user.name, email: user.email, avatar: user.avatar },
    });
  } catch (err) {
    sendError(res, err);
  }
}

export async function me(req: AuthedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized");
    res.json({ user: req.user });
  } catch (err) {
    sendError(res, err);
  }
}
