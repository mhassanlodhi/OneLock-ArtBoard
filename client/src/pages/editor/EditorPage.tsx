import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { Stage as KonvaStage } from "konva/lib/Stage";
import { useAuthStore } from "../../store/authStore";
import { useEditorStore, isHoldingLock } from "../../store/editorStore";
import { getProject } from "../../api/projects";
import { getFile, saveFile, acquireLock, releaseLock } from "../../api/files";
import { useSocketFileRoom } from "../../hooks/useSocketFileRoom";
import { EditorCanvas } from "../../components/editor/EditorCanvas";
import { EditorToolbar } from "../../components/editor/EditorToolbar";
import { EditorStatusPanel } from "../../components/editor/EditorStatusPanel";
import { newCircle, newLine, newPolygon, newRect, newText } from "../../utils/shapeFactory";
import { downloadJson, downloadStagePng } from "../../utils/exportPng";
import type { CanvasObject, TextShape } from "../../types/canvas";

export function EditorPage() {
  const { projectId, fileId } = useParams<{ projectId: string; fileId: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);

  const canvasState = useEditorStore((s) => s.canvasState);
  const fileMeta = useEditorStore((s) => s.fileMeta);
  const fileName = useEditorStore((s) => s.fileName);
  const projectName = useEditorStore((s) => s.projectName);
  const selectedId = useEditorStore((s) => s.selectedId);
  const dirty = useEditorStore((s) => s.dirty);
  const saveStatus = useEditorStore((s) => s.saveStatus);
  const lockUserId = useEditorStore((s) => s.lockUserId);
  const lockUserName = useEditorStore((s) => s.lockUserName);
  const presence = useEditorStore((s) => s.presence);
  const reset = useEditorStore((s) => s.reset);
  const setObjects = useEditorStore((s) => s.setObjects);
  const setCanvasState = useEditorStore((s) => s.setCanvasState);
  const setSelectedId = useEditorStore((s) => s.setSelectedId);
  const setDirty = useEditorStore((s) => s.setDirty);
  const setSaveStatus = useEditorStore((s) => s.setSaveStatus);

  const [loadError, setLoadError] = useState<string | null>(null);
  const [lockMessage, setLockMessage] = useState<string | null>(null);
  const stageRef = useRef<KonvaStage | null>(null);
  const socketRef = useSocketFileRoom(projectId, fileId);

  const canEdit = isHoldingLock(user, lockUserId);

  useEffect(() => {
    if (!token || !projectId || !fileId) return;
    let cancelled = false;
    (async () => {
      try {
        setLoadError(null);
        const [{ project }, { file }] = await Promise.all([getProject(projectId), getFile(fileId)]);
        if (cancelled) return;
        reset({
          projectId,
          fileId,
          fileName: file.name,
          projectName: project.name,
          canvasState: file.canvasState as never,
          width: file.width,
          height: file.height,
          background: file.background,
          lockUserId: file.lockedByUserId,
          lockUserName: file.lockedByName,
          lockAcquiredAt: file.lockAcquiredAt,
        });
      } catch (e) {
        setLoadError("Could not load file");
        console.error(e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, projectId, fileId, reset]);

  useEffect(() => {
    if (!projectId || !fileId || !dirty || !canEdit) return;
    const t = window.setTimeout(() => {
      socketRef.current?.emit("canvas:update", { fileId, canvasState });
    }, 200);
    return () => window.clearTimeout(t);
  }, [canvasState, dirty, canEdit, fileId, socketRef]);

  useEffect(() => {
    if (!fileId || !dirty || !canEdit) return;
    const t = window.setTimeout(async () => {
      try {
        setSaveStatus("saving");
        await saveFile(fileId, {
          canvasState,
          background: canvasState.background,
        });
        setSaveStatus("saved");
        setDirty(false);
      } catch (e) {
        console.error(e);
        setSaveStatus("error");
      }
    }, 2500);
    return () => window.clearTimeout(t);
  }, [canvasState, dirty, canEdit, fileId, setDirty, setSaveStatus]);

  const center = useMemo(() => {
    const w = fileMeta?.width ?? 800;
    const h = fileMeta?.height ?? 600;
    return { x: w / 2, y: h / 2 };
  }, [fileMeta]);

  const selected = useMemo(
    () => canvasState.objects.find((o) => o.id === selectedId) ?? null,
    [canvasState.objects, selectedId]
  );

  const fillColor =
    selected?.type === "line"
      ? selected.stroke
      : selected && "fill" in selected
        ? (selected as { fill: string }).fill
        : "#60a5fa";
  const strokeColor = selected && "stroke" in selected ? (selected as { stroke: string }).stroke : "#1e3a8a";
  const fontFamily = selected?.type === "text" ? selected.fontFamily : "Arial";
  const fontSize = selected?.type === "text" ? selected.fontSize : 28;
  const applyToSelection = useCallback(
    (fn: (o: CanvasObject) => CanvasObject) => {
      if (!selectedId) return;
      const next = canvasState.objects.map((o) => (o.id === selectedId ? fn(o) : o));
      setObjects(next);
    },
    [canvasState.objects, selectedId, setObjects]
  );

  const handleManualSave = async () => {
    if (!fileId || !canEdit) return;
    try {
      setSaveStatus("saving");
      await saveFile(fileId, { canvasState, background: canvasState.background });
      setSaveStatus("saved");
      setDirty(false);
      socketRef.current?.emit("canvas:update", { fileId, canvasState });
    } catch (e) {
      console.error(e);
      setSaveStatus("error");
    }
  };

  const handleStartEditing = async () => {
    if (!fileId) return;
    setLockMessage(null);
    try {
      const { file } = await acquireLock(fileId);
      useEditorStore.getState().setLock({
        lockUserId: file.lockedByUserId,
        lockUserName: file.lockedByName,
        lockAcquiredAt: file.lockAcquiredAt,
      });
    } catch (err: unknown) {
      const ax = err as { response?: { data?: { lockedByName?: string } } };
      const holder = ax.response?.data?.lockedByName;
      setLockMessage(holder ? `${holder} is editing` : "Could not acquire lock");
    }
  };

  const handleStopEditing = async () => {
    if (!fileId) return;
    try {
      const { file } = await releaseLock(fileId);
      useEditorStore.getState().setLock({
        lockUserId: file.lockedByUserId,
        lockUserName: file.lockedByName,
        lockAcquiredAt: file.lockAcquiredAt,
      });
    } catch (e) {
      console.error(e);
    }
  };

  const viewportRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ w: 900, h: 640 });

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setStageSize({ w: Math.max(320, r.width - 8), h: Math.max(320, r.height - 8) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = useMemo(() => {
    const fw = fileMeta?.width ?? 800;
    const fh = fileMeta?.height ?? 600;
    return Math.min(stageSize.w / fw, stageSize.h / fh, 1.2);
  }, [fileMeta, stageSize]);

  const onLocalChange = useCallback(() => {
    setDirty(true);
    setSaveStatus("idle");
  }, [setDirty, setSaveStatus]);

  if (!projectId || !fileId) {
    return <p className="p-6 text-slate-400">Missing route params</p>;
  }

  if (loadError) {
    return (
      <div className="p-6">
        <p className="text-red-300">{loadError}</p>
        <Link className="mt-4 inline-block text-sky-400 hover:underline" to={`/projects/${projectId}`}>
          Back to project
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-800 bg-slate-950/90 px-4 py-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-400">
            <Link to="/dashboard" className="hover:text-slate-200">
              Dashboard
            </Link>
            <span>/</span>
            <Link to={`/projects/${projectId}`} className="hover:text-slate-200">
              {projectName ?? "Project"}
            </Link>
            <span>/</span>
            <span className="font-medium text-slate-100">{fileName ?? "File"}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>File</span>
            <span>·</span>
            <span>Export</span>
            <span>·</span>
            <span>Collaborate</span>
            <span>·</span>
            <span>Help</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {lockUserName && !canEdit && (
            <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs text-amber-200">
              View only — {lockUserName} is editing
            </span>
          )}
          {canEdit && (
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-200">
              You have the edit lock
            </span>
          )}
          <label className="flex items-center gap-2 text-xs text-slate-400">
            Page
            <input
              type="color"
              value={canvasState.background}
              disabled={!canEdit}
              onChange={(e) => {
                setCanvasState({ ...canvasState, background: e.target.value });
                onLocalChange();
              }}
            />
          </label>
          <button type="button" className="rounded-lg bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700" onClick={handleManualSave} disabled={!canEdit || !dirty}>
            Save
          </button>
          <button
            type="button"
            className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-40"
            onClick={handleStartEditing}
            disabled={canEdit}
          >
            Start editing
          </button>
          <button
            type="button"
            className="rounded-lg border border-slate-600 px-3 py-2 text-sm hover:bg-slate-800 disabled:opacity-40"
            onClick={handleStopEditing}
            disabled={!canEdit}
          >
            Stop editing
          </button>
          <button
            type="button"
            className="rounded-lg border border-slate-600 px-3 py-2 text-sm hover:bg-slate-800"
            onClick={() => {
              if (stageRef.current && fileName) downloadStagePng(stageRef.current, `${fileName}.png`);
            }}
          >
            Export PNG
          </button>
          <button
            type="button"
            className="rounded-lg border border-slate-600 px-3 py-2 text-sm hover:bg-slate-800"
            onClick={() => downloadJson(`${fileName ?? "design"}.json`, canvasState)}
          >
            Export JSON
          </button>
          <button type="button" className="rounded-lg border border-slate-600 px-3 py-2 text-sm hover:bg-slate-800" onClick={() => navigate(`/projects/${projectId}`)}>
            Close
          </button>
        </div>
      </header>
      {lockMessage && <div className="bg-red-950/40 px-4 py-2 text-sm text-red-200">{lockMessage}</div>}
      <EditorToolbar
        disabled={!canEdit}
        fillColor={typeof fillColor === "string" ? fillColor : "#60a5fa"}
        strokeColor={typeof strokeColor === "string" ? strokeColor : "#1e3a8a"}
        fontFamily={fontFamily}
        fontSize={fontSize}
        onAddRect={() => {
          const o = newRect(center.x, center.y);
          setObjects([...canvasState.objects, o]);
          setSelectedId(o.id);
          onLocalChange();
        }}
        onAddCircle={() => {
          const o = newCircle(center.x, center.y);
          setObjects([...canvasState.objects, o]);
          setSelectedId(o.id);
          onLocalChange();
        }}
        onAddLine={() => {
          const o = newLine(center.x, center.y);
          setObjects([...canvasState.objects, o]);
          setSelectedId(o.id);
          onLocalChange();
        }}
        onAddPolygon={() => {
          const o = newPolygon(center.x, center.y);
          setObjects([...canvasState.objects, o]);
          setSelectedId(o.id);
          onLocalChange();
        }}
        onAddText={() => {
          const o = newText(center.x, center.y);
          setObjects([...canvasState.objects, o]);
          setSelectedId(o.id);
          onLocalChange();
        }}
        onDelete={() => {
          if (!selectedId) return;
          setObjects(canvasState.objects.filter((o) => o.id !== selectedId));
          setSelectedId(null);
          onLocalChange();
        }}
        onFillChange={(c) => {
          applyToSelection((o) => {
            if (o.type === "line") return { ...o, stroke: c };
            if ("fill" in o) return { ...o, fill: c } as CanvasObject;
            return o;
          });
          onLocalChange();
        }}
        onStrokeChange={(c) => {
          applyToSelection((o) => {
            if ("stroke" in o) return { ...o, stroke: c } as CanvasObject;
            return o;
          });
          onLocalChange();
        }}
        onFontFamily={(f) => {
          applyToSelection((o) => (o.type === "text" ? { ...o, fontFamily: f } : o));
          onLocalChange();
        }}
        onFontSize={(n) => {
          applyToSelection((o) => (o.type === "text" ? { ...o, fontSize: n } : o));
          onLocalChange();
        }}
        onToggleBold={() => {
          applyToSelection((o) => {
            if (o.type !== "text") return o;
            const t = o as TextShape;
            const has = t.fontStyle.includes("bold");
            const rest = t.fontStyle.replace("bold", "").replace("  ", " ").trim();
            return { ...t, fontStyle: has ? rest || "normal" : `${rest} bold`.trim() };
          });
          onLocalChange();
        }}
        onToggleItalic={() => {
          applyToSelection((o) => {
            if (o.type !== "text") return o;
            const t = o as TextShape;
            const has = t.fontStyle.includes("italic");
            const rest = t.fontStyle.replace("italic", "").replace("  ", " ").trim();
            return { ...t, fontStyle: has ? rest || "normal" : `${rest} italic`.trim() };
          });
          onLocalChange();
        }}
        onToggleUnderline={() => {
          applyToSelection((o) => {
            if (o.type !== "text") return o;
            const t = o as TextShape;
            const has = t.textDecoration.includes("underline");
            return { ...t, textDecoration: has ? "none" : "underline" };
          });
          onLocalChange();
        }}
      />
      <div className="flex flex-1 flex-col lg:flex-row">
        <div ref={viewportRef} className="relative flex flex-1 items-center justify-center overflow-hidden bg-slate-900/40 p-4">
          {fileMeta && (
            <EditorCanvas
              scale={scale}
              canEdit={canEdit}
              stageWidth={fileMeta.width}
              stageHeight={fileMeta.height}
              onStageReady={(s) => {
                stageRef.current = s;
              }}
              onLocalChange={onLocalChange}
            />
          )}
        </div>
        <EditorStatusPanel
          saveStatus={saveStatus}
          dirty={dirty}
          lockUserName={lockUserName}
          lockUserId={lockUserId}
          currentUserId={user?.id ?? null}
          presence={presence}
        />
      </div>
      <div className="border-t border-slate-800 px-4 py-2 text-xs text-slate-500">
        Canvas {fileMeta?.width}×{fileMeta?.height}px · Autosave runs a few seconds after edits while you hold the lock.
      </div>
    </div>
  );
}
