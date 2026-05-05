import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IProject extends Document {
  name: string;
  ownerId: Types.ObjectId;
  thumbnail: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>(
  {
    name: { type: String, required: true, trim: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    thumbnail: { type: String, default: null },
  },
  { timestamps: true }
);

export const Project: Model<IProject> =
  mongoose.models.Project ?? mongoose.model<IProject>("Project", ProjectSchema);
