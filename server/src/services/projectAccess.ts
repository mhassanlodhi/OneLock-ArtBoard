import mongoose from "mongoose";
import { ProjectMember } from "../models/ProjectMember.js";
import { Project } from "../models/Project.js";
import { HttpError } from "../utils/httpError.js";

export type ProjectAccessRole = "owner" | "collaborator";

export async function assertProjectMember(
  userId: string,
  projectId: string
): Promise<{ role: ProjectAccessRole }> {
  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new HttpError(400, "Invalid project id");
  }
  const member = await ProjectMember.findOne({ projectId, userId }).lean();
  if (!member) {
    throw new HttpError(403, "Forbidden: not a project member");
  }
  return { role: member.role as ProjectAccessRole };
}

export async function assertProjectOwner(userId: string, projectId: string): Promise<void> {
  const { role } = await assertProjectMember(userId, projectId);
  if (role !== "owner") {
    throw new HttpError(403, "Forbidden: owner only");
  }
}

export async function assertFileInProject(fileProjectId: string, projectId: string): Promise<void> {
  if (String(fileProjectId) !== String(projectId)) {
    throw new HttpError(400, "File does not belong to project");
  }
}

export async function getProjectOwnerId(projectId: string): Promise<string> {
  const project = await Project.findById(projectId).lean();
  if (!project) throw new HttpError(404, "Project not found");
  return String(project.ownerId);
}
