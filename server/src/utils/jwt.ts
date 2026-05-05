import jwt, { type SignOptions } from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev_secret_change_me";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? "7d";

export function signToken(userId: string): string {
  const options = { expiresIn: JWT_EXPIRES_IN } as SignOptions;
  return jwt.sign({ sub: userId }, JWT_SECRET, options);
}

export function verifyToken(token: string): { sub: string } {
  const decoded = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload & { sub: string };
  if (!decoded.sub) throw new Error("Invalid token");
  return { sub: decoded.sub };
}

const DRIVE_OAUTH_AUD = "google_drive_oauth";

export function signDriveOAuthState(userId: string): string {
  return jwt.sign({ sub: userId, aud: DRIVE_OAUTH_AUD }, JWT_SECRET, { expiresIn: "10m" } as SignOptions);
}

export function verifyDriveOAuthState(state: string): { sub: string } {
  const decoded = jwt.verify(state, JWT_SECRET, {
    audience: DRIVE_OAUTH_AUD,
  }) as jwt.JwtPayload & { sub: string };
  if (!decoded.sub) throw new Error("Invalid state");
  return { sub: decoded.sub };
}
