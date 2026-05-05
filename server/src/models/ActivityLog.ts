import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IActivityLog extends Document {
  projectId: Types.ObjectId;
  fileId: Types.ObjectId | null;
  userId: Types.ObjectId;
  action: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

const ActivityLogSchema = new Schema<IActivityLog>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    fileId: { type: Schema.Types.ObjectId, ref: "DesignFile", default: null },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const ActivityLog: Model<IActivityLog> =
  mongoose.models.ActivityLog ?? mongoose.model<IActivityLog>("ActivityLog", ActivityLogSchema);
