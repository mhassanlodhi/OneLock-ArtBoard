import type { Response } from "express";
import { z } from "zod";
import type { AuthedRequest } from "../middlewares/authRequired.js";
import { Project } from "../models/Project.js";
import { ProjectMember } from "../models/ProjectMember.js";
import { DesignFile } from "../models/DesignFile.js";
import { User } from "../models/User.js";
import { Invite } from "../models/Invite.js";
import { assertProjectMember, assertProjectOwner } from "../services/projectAccess.js";
import { HttpError, sendError } from "../utils/httpError.js";
import { routeParam } from "../utils/routeParams.js";

const createProjectSchema = z.object({
  name: z.string().min(1).max(200),
});

const patchProjectSchema = z.object({
  name: z.string().min(1).max(200),
});

const inviteSchema = z.object({
  email: z.string().email(),
});

export async function listProjects(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const userId = req.userId!;
    const memberships = await ProjectMember.find({ userId }).lean();
    const projectIds = memberships.map((m) => m.projectId);

    const projects = await Project.find({ _id: { $in: projectIds } })
      .sort({ updatedAt: -1 })
      .lean();

    const ownerIds = [...new Set(projects.map((p) => String(p.ownerId)))];
    const owners = await User.find({ _id: { $in: ownerIds } })
      .select("name email")
      .lean();
    const ownerMap = new Map(owners.map((o) => [String(o._id), o]));

    const fileCounts = await DesignFile.aggregate([
      { $match: { projectId: { $in: projectIds } } },
      { $group: { _id: "$projectId", count: { $sum: 1 } } },
    ]);
    const fileCountMap = new Map(fileCounts.map((f) => [String(f._id), f.count]));

    const collabCounts = await ProjectMember.aggregate([
      { $match: { projectId: { $in: projectIds } } },
      { $group: { _id: "$projectId", count: { $sum: 1 } } },
    ]);
    const collabCountMap = new Map(collabCounts.map((c) => [String(c._id), c.count]));

    const roleMap = new Map(memberships.map((m) => [String(m.projectId), m.role]));

    const items = projects.map((p) => {
      const pid = String(p._id);
      const owner = ownerMap.get(String(p.ownerId));
      return {
        id: pid,
        name: p.name,
        ownerId: String(p.ownerId),
        ownerName: owner?.name ?? "Unknown",
        thumbnail: p.thumbnail,
        updatedAt: p.updatedAt,
        fileCount: fileCountMap.get(pid) ?? 0,
        collaboratorCount: collabCountMap.get(pid) ?? 0,
        role: roleMap.get(pid),
      };
    });

    const owned = items.filter((i) => i.role === "owner");
    const shared = items.filter((i) => i.role === "collaborator");

    res.json({ owned, shared, all: items });
  } catch (err) {
    sendError(res, err);
  }
}

export async function createProject(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const userId = req.userId!;
    const body = createProjectSchema.parse(req.body);
    // Avoid MongoDB multi-document transactions: they require a replica set and fail on default local mongod.
    const p = await Project.create({
      name: body.name,
      ownerId: userId,
      thumbnail: null,
    });
    try {
      await ProjectMember.create({
        projectId: p._id,
        userId,
        role: "owner",
        addedBy: userId,
      });
    } catch (e) {
      await Project.findByIdAndDelete(p._id);
      throw e;
    }
    res.status(201).json({
      project: {
        id: String(p._id),
        name: p.name,
        ownerId: String(p.ownerId),
        thumbnail: p.thumbnail,
        updatedAt: p.updatedAt,
      },
    });
  } catch (err) {
    sendError(res, err);
  }
}

export async function getProject(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const userId = req.userId!;
    const projectId = routeParam(req.params.projectId, "projectId");
    const { role } = await assertProjectMember(userId, projectId);
    const project = await Project.findById(projectId).lean();
    if (!project) throw new HttpError(404, "Project not found");
    const owner = await User.findById(project.ownerId).select("name email").lean();
    const files = await DesignFile.find({ projectId }).sort({ updatedAt: -1 }).lean();
    const members = await ProjectMember.find({ projectId }).lean();
    const users = await User.find({ _id: { $in: members.map((m) => m.userId) } })
      .select("name email")
      .lean();
    const userMap = new Map(users.map((u) => [String(u._id), u]));
    const pendingInvites = await Invite.find({ projectId, status: "pending" }).lean();

    res.json({
      project: {
        id: String(project._id),
        name: project.name,
        ownerId: String(project.ownerId),
        ownerName: owner?.name,
        thumbnail: project.thumbnail,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
        role,
      },
      files: files.map((f) => ({
        id: String(f._id),
        name: f.name,
        templateType: f.templateType,
        width: f.width,
        height: f.height,
        background: f.background,
        updatedAt: f.updatedAt,
        lockedByUserId: f.lockedByUserId ? String(f.lockedByUserId) : null,
        lockedByName: f.lockedByName,
        lockAcquiredAt: f.lockAcquiredAt,
      })),
      members: members.map((m) => ({
        userId: String(m.userId),
        role: m.role,
        name: userMap.get(String(m.userId))?.name,
        email: userMap.get(String(m.userId))?.email,
      })),
      pendingInvites: pendingInvites.map((i) => ({
        id: String(i._id),
        email: i.email,
        status: i.status,
        createdAt: i.createdAt,
      })),
    });
  } catch (err) {
    sendError(res, err);
  }
}

export async function patchProject(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const userId = req.userId!;
    const projectId = routeParam(req.params.projectId, "projectId");
    await assertProjectOwner(userId, projectId);
    const body = patchProjectSchema.parse(req.body);
    const project = await Project.findByIdAndUpdate(projectId, { $set: { name: body.name } }, { new: true }).lean();
    if (!project) throw new HttpError(404, "Project not found");
    res.json({
      project: {
        id: String(project._id),
        name: project.name,
        ownerId: String(project.ownerId),
        updatedAt: project.updatedAt,
      },
    });
  } catch (err) {
    sendError(res, err);
  }
}

export async function listMembers(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const userId = req.userId!;
    const projectId = routeParam(req.params.projectId, "projectId");
    await assertProjectMember(userId, projectId);
    const members = await ProjectMember.find({ projectId }).lean();
    const users = await User.find({ _id: { $in: members.map((m) => m.userId) } })
      .select("name email")
      .lean();
    const userMap = new Map(users.map((u) => [String(u._id), u]));
    res.json({
      members: members.map((m) => ({
        userId: String(m.userId),
        role: m.role,
        name: userMap.get(String(m.userId))?.name,
        email: userMap.get(String(m.userId))?.email,
      })),
    });
  } catch (err) {
    sendError(res, err);
  }
}

export async function inviteMember(req: AuthedRequest, res: Response): Promise<void> {
  try {
    const userId = req.userId!;
    const projectId = routeParam(req.params.projectId, "projectId");
    await assertProjectOwner(userId, projectId);
    const body = inviteSchema.parse(req.body);
    const email = body.email.toLowerCase();

    const targetUser = await User.findOne({ email }).lean();
    if (targetUser) {
      const already = await ProjectMember.findOne({ projectId, userId: targetUser._id });
      if (already) throw new HttpError(409, "User is already a member");
    }

    const invite = await Invite.findOneAndUpdate(
      { projectId, email },
      {
        $setOnInsert: {
          projectId,
          email,
          invitedByUserId: userId,
          status: "pending" as const,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    res.status(201).json({
      invite: {
        id: String(invite._id),
        email: invite.email,
        status: invite.status,
      },
    });
  } catch (err) {
    sendError(res, err);
  }
}
