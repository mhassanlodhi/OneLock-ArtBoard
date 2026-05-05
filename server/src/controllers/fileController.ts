import type { Response } from "express";
import { z } from "zod";
import type { AuthedRequest } from "../middlewares/authRequired.js";
import { DesignFile } from "../models/DesignFile.js";
import type { TemplateType } from "../models/DesignFile.js";
import { assertProjectMember } from "../services/projectAccess.js";
import { acquireLock, releaseLock, assertLockHolder } from "../services/fileLock.js";
import { HttpError, sendError } from "../utils/httpError.js";
import { getTemplateDefaults } from "../utils/canvasTemplates.js";
import { getIo, fileRoom } from "../realtime/hub.js";
import { routeParam } from "../utils/routeParams.js";

const createFileSchema = z.object({
  name: z.string().min(1).max(200),
  templateType: z.enum(["blank", "social-post", "poster", "presentation-slide"]).default("blank"),
});

const patchFileSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  canvasState: z.any().optional(),
  background: z.string().optional(),
});

const saveSchema = z.object({
  canvasState: z.any(),
  background: z.string().optional(),
});

function fileDto(f: {
  _id: unknown;
  projectId: unknown;
  name: string;
  templateType: string;
  width: number;
  height: number;
  background: string;
  canvasState: unknown;
  lockedByUserId?: unknown;
  lockedByName?: string | null;
  lockAcquiredAt?: Date | null;
  updatedAt?: Date;
  createdAt?: Date;
}) {
  return {
    id: String(f._id),
    projectId: String(f.projectId),
    name: f.name,
    templateType: f.templateType,
    width: f.width,
    height: f.height,
    background: f.background,
    canvasState: f.canvasState,
    lockedByUserId: f.lockedByUserId ? String(f.lockedByUserId) : null,
    lockedByName: f.lockedByName ?? null,
    lockAcquiredAt: f.lockAcquiredAt ?? null,
    updatedAt: f.updatedAt,
    createdAt: f.createdAt,
  };
}

export async function listFiles(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const userId = req.userId!;
    const projectId = routeParam(req.params.projectId, "projectId");
    await assertProjectMember(userId, projectId);
    const files = await DesignFile.find({ projectId }).sort({ updatedAt: -1 }).lean();
    res.json({ files: files.map(fileDto) });
  } catch (err) {
    sendError(res, err);
  }
}

export async function createFile(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const userId = req.userId!;
    const projectId = routeParam(req.params.projectId, "projectId");
    await assertProjectMember(userId, projectId);
    const body = createFileSchema.parse(req.body);
    const templateType = body.templateType as TemplateType;
    const defaults = getTemplateDefaults(templateType);
    const file = await DesignFile.create({
      projectId,
      name: body.name,
      templateType,
      width: defaults.width,
      height: defaults.height,
      background: defaults.background,
      canvasState: defaults.canvasState,
      lockedByUserId: null,
      lockedByName: null,
      lockAcquiredAt: null,
    });
    res.status(201).json({ file: fileDto(file.toObject()) });
  } catch (err) {
    sendError(res, err);
  }
}

export async function getFile(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const userId = req.userId!;
    const fileId = routeParam(req.params.fileId, "fileId");
    const file = await DesignFile.findById(fileId).lean();
    if (!file) throw new HttpError(404, "File not found");
    await assertProjectMember(userId, String(file.projectId));
    res.json({ file: fileDto(file) });
  } catch (err) {
    sendError(res, err);
  }
}

export async function patchFile(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const userId = req.userId!;
    const fileId = routeParam(req.params.fileId, "fileId");
    const body = patchFileSchema.parse(req.body);
    const file = await DesignFile.findById(fileId).lean();
    if (!file) throw new HttpError(404, "File not found");
    await assertProjectMember(userId, String(file.projectId));
    await assertLockHolder(fileId, userId);

    const updates: Record<string, unknown> = {};
    if (body.name !== undefined) updates.name = body.name;
    if (body.canvasState !== undefined) updates.canvasState = body.canvasState;
    if (body.background !== undefined) {
      updates.background = body.background;
      if (body.canvasState === undefined && file.canvasState && typeof file.canvasState === "object") {
        updates.canvasState = { ...file.canvasState, background: body.background };
      }
    }

    const updated = await DesignFile.findByIdAndUpdate(fileId, { $set: updates }, { new: true }).lean();
    if (updated && (body.canvasState !== undefined || body.background !== undefined)) {
      const io = getIo();
      io?.to(fileRoom(fileId)).emit("canvas:updated", {
        fileId,
        canvasState: updated.canvasState,
        updatedBy: userId,
      });
    }
    res.json({ file: fileDto(updated!) });
  } catch (err) {
    sendError(res, err);
  }
}

export async function saveFile(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const userId = req.userId!;
    const fileId = routeParam(req.params.fileId, "fileId");
    const body = saveSchema.parse(req.body);
    const file = await DesignFile.findById(fileId).lean();
    if (!file) throw new HttpError(404, "File not found");
    await assertProjectMember(userId, String(file.projectId));
    await assertLockHolder(fileId, userId);

    const canvasState = { ...body.canvasState };
    if (body.background) {
      (canvasState as Record<string, unknown>).background = body.background;
    }

    const updated = await DesignFile.findByIdAndUpdate(
      fileId,
      {
        $set: {
          canvasState,
          ...(body.background ? { background: body.background } : {}),
        },
      },
      { new: true }
    ).lean();

    const io = getIo();
    io?.to(fileRoom(fileId)).emit("canvas:updated", {
      fileId,
      canvasState: updated?.canvasState,
      updatedBy: userId,
    });

    res.json({ file: fileDto(updated!) });
  } catch (err) {
    sendError(res, err);
  }
}

export async function acquireLockHandler(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const userId = req.userId!;
    const fileId = routeParam(req.params.fileId, "fileId");
    const file = await DesignFile.findById(fileId).lean();
    if (!file) throw new HttpError(404, "File not found");
    await assertProjectMember(userId, String(file.projectId));
    const name = req.user?.name ?? "User";
    const result = await acquireLock(fileId, userId, name);
    if (!result.ok) {
      res.status(409).json({
        error: "File is locked",
        lockedByUserId: result.lockedByUserId,
        lockedByName: result.lockedByName,
      });
      return;
    }
    const io = getIo();
    io?.to(fileRoom(fileId)).emit("lock:acquired", {
      fileId,
      lockedByUserId: userId,
      lockedByName: name,
      lockAcquiredAt: result.file.lockAcquiredAt,
    });
    res.json({ file: fileDto(result.file) });
  } catch (err) {
    sendError(res, err);
  }
}

export async function releaseLockHandler(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const userId = req.userId!;
    const fileId = routeParam(req.params.fileId, "fileId");
    const file = await DesignFile.findById(fileId).lean();
    if (!file) throw new HttpError(404, "File not found");
    await assertProjectMember(userId, String(file.projectId));
    await releaseLock(fileId, userId);
    const updated = await DesignFile.findById(fileId).lean();
    const io = getIo();
    io?.to(fileRoom(fileId)).emit("lock:released", {
      fileId,
      file: updated
        ? {
            lockedByUserId: updated.lockedByUserId ? String(updated.lockedByUserId) : null,
            lockedByName: updated.lockedByName,
            lockAcquiredAt: updated.lockAcquiredAt,
          }
        : null,
    });
    res.json({ file: fileDto(updated!) });
  } catch (err) {
    sendError(res, err);
  }
}
