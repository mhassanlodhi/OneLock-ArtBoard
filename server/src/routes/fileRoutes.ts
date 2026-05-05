import { Router } from "express";
import { authRequired } from "../middlewares/authRequired.js";
import {
  getFile,
  patchFile,
  saveFile,
  acquireLockHandler,
  releaseLockHandler,
} from "../controllers/fileController.js";

const r = Router();
r.use(authRequired);

r.get("/:fileId", getFile);
r.patch("/:fileId", patchFile);
r.post("/:fileId/save", saveFile);
r.post("/:fileId/lock/acquire", acquireLockHandler);
r.post("/:fileId/lock/release", releaseLockHandler);

export const fileRoutes = r;
