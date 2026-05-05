import type { Response, NextFunction } from "express";
import type { AuthedRequest } from "./authRequired.js";
import { verifyToken } from "../utils/jwt.js";
import { User } from "../models/User.js";

export async function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    next();
    return;
  }
  try {
    const token = header.slice(7);
    const { sub } = verifyToken(token);
    const user = await User.findById(sub).lean();
    if (user) {
      req.userId = String(user._id);
      req.user = {
        id: String(user._id),
        name: user.name,
        email: user.email,
        avatar: user.avatar,
      };
    }
  } catch {
    /* ignore */
  }
  next();
}
