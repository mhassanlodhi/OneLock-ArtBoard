import { create } from "zustand";
import type { CanvasObject, CanvasState } from "../types/canvas";
import type { AuthUser } from "../types/user";

export type PresenceUser = { userId: string; name: string; socketId: string };

export type SaveStatus = "idle" | "saving" | "saved" | "error";

type EditorState = {
  projectId: string | null;
  fileId: string | null;
  fileName: string | null;
  projectName: string | null;
  canvasState: CanvasState;
  fileMeta: { width: number; height: number; background: string } | null;
  selectedId: string | null;
  dirty: boolean;
  saveStatus: SaveStatus;
  lockUserId: string | null;
  lockUserName: string | null;
  lockAcquiredAt: string | null;
  presence: PresenceUser[];
  reset: (payload: {
    projectId: string;
    fileId: string;
    fileName: string;
    projectName: string;
    canvasState: CanvasState;
    width: number;
    height: number;
    background: string;
    lockUserId: string | null;
    lockUserName: string | null;
    lockAcquiredAt: string | null;
  }) => void;
  setCanvasState: (s: CanvasState, opts?: { markDirty?: boolean }) => void;
  setObjects: (objects: CanvasObject[]) => void;
  setSelectedId: (id: string | null) => void;
  setDirty: (v: boolean) => void;
  setSaveStatus: (s: SaveStatus) => void;
  setLock: (payload: { lockUserId: string | null; lockUserName: string | null; lockAcquiredAt: string | null }) => void;
  setPresence: (users: PresenceUser[]) => void;
  applyRemoteCanvas: (canvasState: CanvasState) => void;
};

const defaultCanvas: CanvasState = { version: 1, background: "#ffffff", objects: [] };

export const useEditorStore = create<EditorState>((set) => ({
  projectId: null,
  fileId: null,
  fileName: null,
  projectName: null,
  canvasState: defaultCanvas,
  fileMeta: null,
  selectedId: null,
  dirty: false,
  saveStatus: "idle",
  lockUserId: null,
  lockUserName: null,
  lockAcquiredAt: null,
  presence: [],
  reset: (payload) =>
    set({
      projectId: payload.projectId,
      fileId: payload.fileId,
      fileName: payload.fileName,
      projectName: payload.projectName,
      canvasState: payload.canvasState,
      fileMeta: { width: payload.width, height: payload.height, background: payload.background },
      selectedId: null,
      dirty: false,
      saveStatus: "idle",
      lockUserId: payload.lockUserId,
      lockUserName: payload.lockUserName,
      lockAcquiredAt: payload.lockAcquiredAt,
      presence: [],
    }),
  setCanvasState: (canvasState, opts) =>
    set((prev) => ({
      canvasState,
      dirty: opts?.markDirty === false ? prev.dirty : true,
    })),
  setObjects: (objects) =>
    set((prev) => ({
      canvasState: { ...prev.canvasState, objects },
      dirty: true,
    })),
  setSelectedId: (selectedId) => set({ selectedId }),
  setDirty: (dirty) => set({ dirty }),
  setSaveStatus: (saveStatus) => set({ saveStatus }),
  setLock: (payload) =>
    set({
      lockUserId: payload.lockUserId,
      lockUserName: payload.lockUserName,
      lockAcquiredAt: payload.lockAcquiredAt,
    }),
  setPresence: (presence) => set({ presence }),
  applyRemoteCanvas: (canvasState) =>
    set({
      canvasState,
      dirty: false,
    }),
}));

export function isHoldingLock(user: AuthUser | null, lockUserId: string | null): boolean {
  if (!user || !lockUserId) return false;
  return user.id === lockUserId;
}
