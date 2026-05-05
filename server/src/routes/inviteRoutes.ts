import { Router } from "express";
import { authRequired } from "../middlewares/authRequired.js";
import { listMyInvites, acceptInvite } from "../controllers/inviteController.js";

const r = Router();
r.use(authRequired);

r.get("/", listMyInvites);
r.post("/:inviteId/accept", acceptInvite);

export const inviteRoutes = r;
