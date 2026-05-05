import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export type TemplateType = "blank" | "social-post" | "poster" | "presentation-slide";

export interface IDesignFile extends Document {
  projectId: Types.ObjectId;
  name: string;
  templateType: TemplateType;
  width: number;
  height: number;
  background: string;
  canvasState: Record<string, unknown>;
  lockedByUserId: Types.ObjectId | null;
  lockedByName: string | null;
  lockAcquiredAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const DesignFileSchema = new Schema<IDesignFile>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    name: { type: String, required: true, trim: true },
    templateType: {
      type: String,
      enum: ["blank", "social-post", "poster", "presentation-slide"],
      default: "blank",
    },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    background: { type: String, default: "#ffffff" },
    canvasState: { type: Schema.Types.Mixed, default: () => ({ version: 1, background: "#ffffff", objects: [] }) },
    lockedByUserId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    lockedByName: { type: String, default: null },
    lockAcquiredAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const DesignFile: Model<IDesignFile> =
  mongoose.models.DesignFile ?? mongoose.model<IDesignFile>("DesignFile", DesignFileSchema);
