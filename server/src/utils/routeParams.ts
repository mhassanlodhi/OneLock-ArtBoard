import { HttpError } from "./httpError.js";

export function routeParam(value: string | string[] | undefined, label: string): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) throw new HttpError(400, `Missing ${label}`);
  return raw;
}
