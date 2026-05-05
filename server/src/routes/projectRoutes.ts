import { Router } from "express";
import { authRequired } from "../middlewares/authRequired.js";
import {
  listProjects,
  createProject,
  getProject,
  patchProject,
  listMembers,
  inviteMember,
} from "../controllers/projectController.js";
import {
  listFiles,
  createFile,
} from "../controllers/fileController.js";

const r = Router();
r.use(authRequired);

r.get("/", listProjects);
r.post("/", createProject);
r.get("/:projectId", getProject);
r.patch("/:projectId", patchProject);
r.get("/:projectId/members", listMembers);
r.post("/:projectId/invite", inviteMember);

r.get("/:projectId/files", listFiles);
r.post("/:projectId/files", createFile);

export const projectRoutes = r;
