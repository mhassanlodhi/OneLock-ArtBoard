import mongoose from "mongoose";
import { DesignFile } from "../models/DesignFile.js";
import { HttpError } from "../utils/httpError.js";

export async function acquireLock(
  fileId: string,
  userId: string,
  userName: string
): Promise<{ ok: true; file: import("mongoose").FlattenMaps<import("../models/DesignFile.js").IDesignFile> } | { ok: false; lockedByUserId: string; lockedByName: string | null }> {
  if (!mongoose.Types.ObjectId.isValid(fileId)) {
    throw new HttpError(400, "Invalid file id");
  }
  const updated = await DesignFile.findOneAndUpdate(
    { _id: fileId, lockedByUserId: null },
    {
      $set: {
        lockedByUserId: new mongoose.Types.ObjectId(userId),
        lockedByName: userName,
        lockAcquiredAt: new Date(),
      },
    },
    { new: true }
  ).lean();

  if (updated) {
    return { ok: true, file: updated };
  }

  const current = await DesignFile.findById(fileId).lean();
  if (!current) throw new HttpError(404, "File not found");
  if (String(current.lockedByUserId) === userId) {
    return { ok: true, file: current };
  }
  return {
    ok: false,
    lockedByUserId: String(current.lockedByUserId),
    lockedByName: current.lockedByName,
  };
}

export async function releaseLock(fileId: string, userId: string): Promise<void> {
  if (!mongoose.Types.ObjectId.isValid(fileId)) {
    throw new HttpError(400, "Invalid file id");
  }
  const result = await DesignFile.findOneAndUpdate(
    { _id: fileId, lockedByUserId: userId },
    {
      $set: {
        lockedByUserId: null,
        lockedByName: null,
        lockAcquiredAt: null,
      },
    },
    { new: true }
  ).lean();
  if (!result) {
    const file = await DesignFile.findById(fileId).lean();
    if (!file) throw new HttpError(404, "File not found");
    throw new HttpError(403, "You do not hold the edit lock");
  }
}

export async function forceReleaseLockIfHolder(fileId: string, userId: string): Promise<boolean> {
  if (!mongoose.Types.ObjectId.isValid(fileId)) return false;
  const result = await DesignFile.findOneAndUpdate(
    { _id: fileId, lockedByUserId: userId },
    {
      $set: {
        lockedByUserId: null,
        lockedByName: null,
        lockAcquiredAt: null,
      },
    },
    { new: true }
  ).lean();
  return !!result;
}

export async function assertLockHolder(fileId: string, userId: string): Promise<void> {
  const file = await DesignFile.findById(fileId).lean();
  if (!file) throw new HttpError(404, "File not found");
  if (!file.lockedByUserId || String(file.lockedByUserId) !== userId) {
    throw new HttpError(403, "Edit lock required to modify this file");
  }
}
