import { http } from "./http";
import type { CanvasState } from "../types/canvas";
import type { DesignFileDetail } from "../types/api";

export async function getFile(fileId: string): Promise<{ file: DesignFileDetail }> {
  const { data } = await http.get(`/api/files/${fileId}`);
  return data;
}

export async function patchFile(
  fileId: string,
  body: { name?: string; canvasState?: CanvasState; background?: string }
): Promise<{ file: DesignFileDetail }> {
  const { data } = await http.patch(`/api/files/${fileId}`, body);
  return data;
}

export async function saveFile(
  fileId: string,
  body: { canvasState: CanvasState; background?: string }
): Promise<{ file: DesignFileDetail }> {
  const { data } = await http.post(`/api/files/${fileId}/save`, body);
  return data;
}

export async function acquireLock(fileId: string): Promise<{ file: DesignFileDetail }> {
  const { data } = await http.post(`/api/files/${fileId}/lock/acquire`);
  return data;
}

export async function releaseLock(fileId: string): Promise<{ file: DesignFileDetail }> {
  const { data } = await http.post(`/api/files/${fileId}/lock/release`);
  return data;
}
