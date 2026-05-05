import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export type MemberRole = "owner" | "collaborator";

export interface IProjectMember extends Document {
  projectId: Types.ObjectId;
  userId: Types.ObjectId;
  role: MemberRole;
  addedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectMemberSchema = new Schema<IProjectMember>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["owner", "collaborator"], required: true },
    addedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

ProjectMemberSchema.index({ projectId: 1, userId: 1 }, { unique: true });

export const ProjectMember: Model<IProjectMember> =
  mongoose.models.ProjectMember ??
  mongoose.model<IProjectMember>("ProjectMember", ProjectMemberSchema);
