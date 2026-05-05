import type { Response } from "express";
import type { AuthedRequest } from "../middlewares/authRequired.js";
import { Invite } from "../models/Invite.js";
import { User } from "../models/User.js";
import { ProjectMember } from "../models/ProjectMember.js";
import { HttpError, sendError } from "../utils/httpError.js";
import { routeParam } from "../utils/routeParams.js";

export async function listMyInvites(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const userId = req.userId!;
    const user = await User.findById(userId).lean();
    if (!user) throw new HttpError(401, "Unauthorized");
    const email = user.email.toLowerCase();
    const invites = await Invite.find({ email, status: "pending" }).sort({ createdAt: -1 }).lean();
    res.json({
      invites: invites.map((i) => ({
        id: String(i._id),
        projectId: String(i.projectId),
        email: i.email,
        status: i.status,
        createdAt: i.createdAt,
      })),
    });
  } catch (err) {
    sendError(res, err);
  }
}

export async function acceptInvite(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const userId = req.userId!;
    const inviteId = routeParam(req.params.inviteId, "inviteId");
    const user = await User.findById(userId).lean();
    if (!user) throw new HttpError(401, "Unauthorized");
    const email = user.email.toLowerCase();

    const invite = await Invite.findById(inviteId).lean();
    if (!invite) throw new HttpError(404, "Invite not found");
    if (invite.email !== email) throw new HttpError(403, "This invite is not for your account");
    if (invite.status !== "pending") throw new HttpError(400, "Invite already handled");

    await Invite.findByIdAndUpdate(inviteId, { $set: { status: "accepted" } });
    await ProjectMember.findOneAndUpdate(
      { projectId: invite.projectId, userId },
      {
        $setOnInsert: {
          projectId: invite.projectId,
          userId,
          role: "collaborator" as const,
          addedBy: invite.invitedByUserId,
        },
      },
      { upsert: true, new: true }
    );
    res.json({ ok: true, projectId: String(invite.projectId) });
  } catch (err) {
    sendError(res, err);
  }
}
