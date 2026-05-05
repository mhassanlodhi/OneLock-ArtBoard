import type { CanvasState } from "./canvas";

export type ProjectSummary = {
  id: string;
  name: string;
  ownerId: string;
  ownerName: string;
  thumbnail: string | null;
  updatedAt: string;
  fileCount: number;
  collaboratorCount: number;
  role: "owner" | "collaborator";
};

export type DesignFileSummary = {
  id: string;
  name: string;
  templateType: string;
  width: number;
  height: number;
  background: string;
  updatedAt: string;
  lockedByUserId: string | null;
  lockedByName: string | null;
  lockAcquiredAt: string | null;
};

export type DesignFileDetail = DesignFileSummary & {
  projectId: string;
  canvasState: CanvasState;
  createdAt?: string;
};

export type ProjectMember = {
  userId: string;
  role: string;
  name?: string;
  email?: string;
};

export type PendingInvite = {
  id: string;
  email: string;
  status: string;
  createdAt: string;
};

export type InviteItem = {
  id: string;
  projectId: string;
  email: string;
  status: string;
  createdAt: string;
};
