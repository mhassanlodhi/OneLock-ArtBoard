import type { Request, Response, NextFunction } from "express";
import { verifyToken } from "../utils/jwt.js";
import { User } from "../models/User.js";
import { HttpError } from "../utils/httpError.js";

export interface AuthedRequest extends Request {
  userId?: string;
  user?: { id: string; name: string; email: string; avatar: string | null };
}

export async function authRequired(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new HttpError(401, "Unauthorized");
    }
    const token = header.slice(7);
    const { sub } = verifyToken(token);
    const user = await User.findById(sub).lean();
    if (!user) throw new HttpError(401, "Unauthorized");
    req.userId = String(user._id);
    req.user = {
      id: String(user._id),
      name: user.name,
      email: user.email,
      avatar: user.avatar,
    };
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
}
