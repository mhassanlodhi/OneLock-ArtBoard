import { http } from "./http";
import type { DesignFileDetail, DesignFileSummary, PendingInvite, ProjectMember, ProjectSummary } from "../types/api";

export async function listProjects(): Promise<{
  owned: ProjectSummary[];
  shared: ProjectSummary[];
  all: ProjectSummary[];
}> {
  const { data } = await http.get("/api/projects");
  return data;
}

export async function createProject(name: string): Promise<{ project: ProjectSummary }> {
  const { data } = await http.post("/api/projects", { name });
  return data;
}

export async function getProject(projectId: string): Promise<{
  project: {
    id: string;
    name: string;
    ownerId: string;
    ownerName?: string;
    thumbnail: string | null;
    createdAt: string;
    updatedAt: string;
    role: string;
  };
  files: DesignFileSummary[];
  members: ProjectMember[];
  pendingInvites: PendingInvite[];
}> {
  const { data } = await http.get(`/api/projects/${projectId}`);
  return data;
}

export async function patchProject(projectId: string, name: string): Promise<unknown> {
  const { data } = await http.patch(`/api/projects/${projectId}`, { name });
  return data;
}

export async function inviteToProject(projectId: string, email: string): Promise<unknown> {
  const { data } = await http.post(`/api/projects/${projectId}/invite`, { email });
  return data;
}

export async function listFiles(projectId: string): Promise<{ files: DesignFileDetail[] }> {
  const { data } = await http.get(`/api/projects/${projectId}/files`);
  return data;
}

export async function createFile(
  projectId: string,
  payload: { name: string; templateType: string }
): Promise<{ file: DesignFileDetail }> {
  const { data } = await http.post(`/api/projects/${projectId}/files`, payload);
  return data;
}
