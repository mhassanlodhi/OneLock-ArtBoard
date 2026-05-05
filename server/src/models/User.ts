import mongoose, { Schema, type Document, type Model } from "mongoose";

export type AuthProvider = "local" | "google";

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string | null;
  authProvider: AuthProvider;
  googleId: string | null;
  avatar: string | null;
  /** Stored for Google Drive API; not selected by default. */
  googleDriveRefreshToken: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, default: null },
    authProvider: { type: String, enum: ["local", "google"], default: "local" },
    googleId: { type: String, default: null, sparse: true },
    avatar: { type: String, default: null },
    googleDriveRefreshToken: { type: String, default: null, select: false },
  },
  { timestamps: true }
);

export const User: Model<IUser> =
  mongoose.models.User ?? mongoose.model<IUser>("User", UserSchema);
