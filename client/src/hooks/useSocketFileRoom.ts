import { useEffect, useRef, type MutableRefObject } from "react";
import { io, type Socket } from "socket.io-client";
import { useAuthStore } from "../store/authStore";
import { useEditorStore } from "../store/editorStore";

function socketBaseUrl(): string {
  const env = import.meta.env.VITE_API_URL?.trim();
  if (env) return env.replace(/\/$/, "");
  // Dev: same origin as the Vite app — `vite.config.ts` proxies `/socket.io` to the API.
  if (import.meta.env.DEV) return window.location.origin;
  return window.location.origin;
}

export function useSocketFileRoom(
  projectId: string | undefined,
  fileId: string | undefined
): MutableRefObject<Socket | null> {
  const token = useAuthStore((s) => s.token);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!token || !projectId || !fileId) return;

    const socket = io(socketBaseUrl(), {
      transports: ["websocket"],
      auth: { token },
    });
    socketRef.current = socket;

    const join = () =>
      new Promise<void>((resolve, reject) => {
        socket.emit("file:join", { fileId, projectId }, (err: string | null) => {
          if (err) reject(new Error(err));
          else resolve();
        });
      });

    join().catch(console.error);

    socket.on("presence:update", (payload: { fileId: string; users: { userId: string; name: string; socketId: string }[] }) => {
      if (payload.fileId !== fileId) return;
      useEditorStore.getState().setPresence(payload.users);
    });

    socket.on(
      "lock:acquired",
      (payload: { fileId: string; lockedByUserId: string; lockedByName: string | null; lockAcquiredAt?: string | null }) => {
        if (payload.fileId !== fileId) return;
        useEditorStore.getState().setLock({
          lockUserId: payload.lockedByUserId,
          lockUserName: payload.lockedByName,
          lockAcquiredAt: payload.lockAcquiredAt ?? new Date().toISOString(),
        });
      }
    );

    socket.on("lock:released", (payload: { fileId: string; file: { lockedByUserId: string | null; lockedByName: string | null; lockAcquiredAt: string | null } | null }) => {
      if (payload.fileId !== fileId) return;
      const f = payload.file;
      useEditorStore.getState().setLock({
        lockUserId: f?.lockedByUserId ?? null,
        lockUserName: f?.lockedByName ?? null,
        lockAcquiredAt: f?.lockAcquiredAt ?? null,
      });
    });

    socket.on("lock:denied", (payload: { fileId: string; lockedByName: string | null }) => {
      if (payload.fileId !== fileId) return;
      console.warn("Lock denied", payload);
    });

    socket.on("canvas:updated", (payload: { fileId: string; canvasState: { version: number; background: string; objects: unknown[] } }) => {
      if (payload.fileId !== fileId) return;
      useEditorStore.getState().applyRemoteCanvas(payload.canvasState as never);
    });

    return () => {
      socket.emit("file:leave", { fileId }, () => undefined);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, projectId, fileId]);

  return socketRef;
}
