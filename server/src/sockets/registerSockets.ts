import type { Server, Socket } from "socket.io";
import { verifyToken } from "../utils/jwt.js";
import { User } from "../models/User.js";
import { DesignFile } from "../models/DesignFile.js";
import { assertProjectMember } from "../services/projectAccess.js";
import { acquireLock, releaseLock, forceReleaseLockIfHolder } from "../services/fileLock.js";
import { z } from "zod";

export type PresenceEntry = { userId: string; name: string; socketId: string };

const fileRoom = (fileId: string) => `file:${fileId}`;

const presenceByFile = new Map<string, Map<string, PresenceEntry>>();

function getPresenceList(fileId: string): PresenceEntry[] {
  const m = presenceByFile.get(fileId);
  if (!m) return [];
  return [...m.values()];
}

function addPresence(fileId: string, socketId: string, entry: PresenceEntry): void {
  let m = presenceByFile.get(fileId);
  if (!m) {
    m = new Map();
    presenceByFile.set(fileId, m);
  }
  m.set(socketId, entry);
}

function removePresence(fileId: string, socketId: string): PresenceEntry[] {
  const m = presenceByFile.get(fileId);
  if (!m) return getPresenceList(fileId);
  m.delete(socketId);
  if (m.size === 0) presenceByFile.delete(fileId);
  return getPresenceList(fileId);
}

const joinPayload = z.object({
  fileId: z.string(),
  projectId: z.string(),
});

const fileIdPayload = z.object({
  fileId: z.string(),
});

const lockPayload = z.object({
  fileId: z.string(),
});

const canvasPayload = z.object({
  fileId: z.string(),
  canvasState: z.any(),
});

async function verifyFileInProject(fileId: string, projectId: string): Promise<void> {
  const file = await DesignFile.findById(fileId).lean();
  if (!file) throw new Error("File not found");
  if (String(file.projectId) !== projectId) throw new Error("File not in project");
}

export function registerSockets(io: Server): void {
  io.use(async (socket, next) => {
    try {
      const token = (socket.handshake.auth as { token?: string }).token;
      if (!token) {
        next(new Error("Unauthorized"));
        return;
      }
      const { sub } = verifyToken(token);
      const user = await User.findById(sub).lean();
      if (!user) {
        next(new Error("Unauthorized"));
        return;
      }
      (socket.data as { userId: string; userName: string }).userId = String(user._id);
      (socket.data as { userId: string; userName: string }).userName = user.name;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket: Socket) => {
    const { userId, userName } = socket.data as { userId: string; userName: string };
    let activeFileId: string | null = null;

    const broadcastPresence = (fileId: string) => {
      io.to(fileRoom(fileId)).emit("presence:update", { fileId, users: getPresenceList(fileId) });
    };

    socket.on("file:join", async (raw: unknown, ack?: (err: string | null) => void) => {
      try {
        const payload = joinPayload.parse(raw);
        await assertProjectMember(userId, payload.projectId);
        await verifyFileInProject(payload.fileId, payload.projectId);
        if (activeFileId && activeFileId !== payload.fileId) {
          socket.leave(fileRoom(activeFileId));
          const left = removePresence(activeFileId, socket.id);
          io.to(fileRoom(activeFileId)).emit("presence:update", { fileId: activeFileId, users: left });
          io.to(fileRoom(activeFileId)).emit("user:left", { fileId: activeFileId, userId, socketId: socket.id });
          await forceReleaseLockIfHolder(activeFileId, userId);
          const f = await DesignFile.findById(activeFileId).lean();
          io.to(fileRoom(activeFileId)).emit("lock:released", {
            fileId: activeFileId,
            file: f
              ? {
                  lockedByUserId: f.lockedByUserId ? String(f.lockedByUserId) : null,
                  lockedByName: f.lockedByName,
                  lockAcquiredAt: f.lockAcquiredAt,
                }
              : null,
          });
        }
        activeFileId = payload.fileId;
        await socket.join(fileRoom(payload.fileId));
        addPresence(payload.fileId, socket.id, { userId, name: userName, socketId: socket.id });
        broadcastPresence(payload.fileId);
        io.to(fileRoom(payload.fileId)).emit("user:joined", {
          fileId: payload.fileId,
          userId,
          name: userName,
          socketId: socket.id,
        });
        ack?.(null);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "join failed";
        ack?.(msg);
      }
    });

    socket.on("file:leave", async (raw: unknown, ack?: (err: string | null) => void) => {
      try {
        const payload = fileIdPayload.parse(raw);
        const fileId = payload.fileId;
        socket.leave(fileRoom(fileId));
        const users = removePresence(fileId, socket.id);
        io.to(fileRoom(fileId)).emit("presence:update", { fileId, users });
        io.to(fileRoom(fileId)).emit("user:left", { fileId, userId, socketId: socket.id });
        await forceReleaseLockIfHolder(fileId, userId);
        const f = await DesignFile.findById(fileId).lean();
        io.to(fileRoom(fileId)).emit("lock:released", {
          fileId,
          file: f
            ? {
                lockedByUserId: f.lockedByUserId ? String(f.lockedByUserId) : null,
                lockedByName: f.lockedByName,
                lockAcquiredAt: f.lockAcquiredAt,
              }
            : null,
        });
        if (activeFileId === fileId) activeFileId = null;
        ack?.(null);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "leave failed";
        ack?.(msg);
      }
    });

    socket.on("lock:request", async (raw: unknown) => {
      try {
        const { fileId } = lockPayload.parse(raw);
        const file = await DesignFile.findById(fileId).lean();
        if (!file) return;
        await assertProjectMember(userId, String(file.projectId));
        const result = await acquireLock(fileId, userId, userName);
        if (!result.ok) {
          socket.emit("lock:denied", {
            fileId,
            lockedByUserId: result.lockedByUserId,
            lockedByName: result.lockedByName,
          });
          return;
        }
        io.to(fileRoom(fileId)).emit("lock:acquired", {
          fileId,
          lockedByUserId: userId,
          lockedByName: userName,
          lockAcquiredAt: result.file.lockAcquiredAt,
        });
      } catch {
        /* ignore */
      }
    });

    socket.on("lock:release", async (raw: unknown) => {
      try {
        const { fileId } = lockPayload.parse(raw);
        const file = await DesignFile.findById(fileId).lean();
        if (!file) return;
        await assertProjectMember(userId, String(file.projectId));
        try {
          await releaseLock(fileId, userId);
        } catch {
          return;
        }
        const updated = await DesignFile.findById(fileId).lean();
        io.to(fileRoom(fileId)).emit("lock:released", {
          fileId,
          file: updated
            ? {
                lockedByUserId: updated.lockedByUserId ? String(updated.lockedByUserId) : null,
                lockedByName: updated.lockedByName,
                lockAcquiredAt: updated.lockAcquiredAt,
              }
            : null,
        });
      } catch {
        /* ignore */
      }
    });

    socket.on("canvas:update", async (raw: unknown) => {
      try {
        const payload = canvasPayload.parse(raw);
        const file = await DesignFile.findById(payload.fileId).lean();
        if (!file) return;
        if (!file.lockedByUserId || String(file.lockedByUserId) !== userId) return;
        await assertProjectMember(userId, String(file.projectId));
        socket.to(fileRoom(payload.fileId)).emit("canvas:updated", {
          fileId: payload.fileId,
          canvasState: payload.canvasState,
          updatedBy: userId,
        });
      } catch {
        /* ignore */
      }
    });

    socket.on("disconnect", async () => {
      if (!activeFileId) return;
      const fileId = activeFileId;
      socket.leave(fileRoom(fileId));
      const users = removePresence(fileId, socket.id);
      io.to(fileRoom(fileId)).emit("presence:update", { fileId, users });
      io.to(fileRoom(fileId)).emit("user:left", { fileId, userId, socketId: socket.id });
      await forceReleaseLockIfHolder(fileId, userId);
      const f = await DesignFile.findById(fileId).lean();
      io.to(fileRoom(fileId)).emit("lock:released", {
        fileId,
        file: f
          ? {
              lockedByUserId: f.lockedByUserId ? String(f.lockedByUserId) : null,
              lockedByName: f.lockedByName,
              lockAcquiredAt: f.lockAcquiredAt,
            }
          : null,
      });
    });
  });
}
