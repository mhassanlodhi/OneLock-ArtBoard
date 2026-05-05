import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export type InviteStatus = "pending" | "accepted";

export interface IInvite extends Document {
  projectId: Types.ObjectId;
  email: string;
  invitedByUserId: Types.ObjectId;
  status: InviteStatus;
  createdAt: Date;
  updatedAt: Date;
}

const InviteSchema = new Schema<IInvite>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    invitedByUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["pending", "accepted"], default: "pending" },
  },
  { timestamps: true }
);

InviteSchema.index({ projectId: 1, email: 1 }, { unique: true });

export const Invite: Model<IInvite> =
  mongoose.models.Invite ?? mongoose.model<IInvite>("Invite", InviteSchema);
