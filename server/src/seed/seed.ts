import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { connectDb } from "../config/db.js";
import { User } from "../models/User.js";
import { Project } from "../models/Project.js";
import { ProjectMember } from "../models/ProjectMember.js";
import { DesignFile } from "../models/DesignFile.js";
import { Invite } from "../models/Invite.js";
import { v4 as uuidv4 } from "uuid";

const MONGODB_URI = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/collab_graphics_editor";

async function run(): Promise<void> {
  await connectDb(MONGODB_URI);

  const demoEmails = ["alice@demo.local", "bob@demo.local"];
  await Invite.deleteMany({ email: { $in: demoEmails } });
  const usersToRemove = await User.find({ email: { $in: demoEmails } }).lean();
  const userIds = usersToRemove.map((u) => u._id);
  if (userIds.length) {
    const memberships = await ProjectMember.find({ userId: { $in: userIds } }).lean();
    const projectIds = [...new Set(memberships.map((m) => String(m.projectId)))];
    await DesignFile.deleteMany({ projectId: { $in: projectIds } });
    await ProjectMember.deleteMany({ projectId: { $in: projectIds } });
    await Project.deleteMany({ _id: { $in: projectIds } });
    await User.deleteMany({ _id: { $in: userIds } });
  }

  const passwordHash = await bcrypt.hash("demo123", 10);
  const alice = await User.create({
    name: "Alice Demo",
    email: "alice@demo.local",
    passwordHash,
    authProvider: "local",
    googleId: null,
    avatar: null,
  });
  const bob = await User.create({
    name: "Bob Demo",
    email: "bob@demo.local",
    passwordHash,
    authProvider: "local",
    googleId: null,
    avatar: null,
  });

  const project = await Project.create({
    name: "Demo Marketing Board",
    ownerId: alice._id,
    thumbnail: null,
  });

  await ProjectMember.create([
    { projectId: project._id, userId: alice._id, role: "owner", addedBy: alice._id },
    { projectId: project._id, userId: bob._id, role: "collaborator", addedBy: alice._id },
  ]);

  const canvasA = {
    version: 1,
    background: "#ffffff",
    objects: [
      {
        id: uuidv4(),
        type: "rect",
        x: 80,
        y: 80,
        width: 320,
        height: 200,
        fill: "#60a5fa",
        stroke: "#1e3a8a",
        strokeWidth: 2,
        rotation: 0,
      },
      {
        id: uuidv4(),
        type: "text",
        x: 120,
        y: 320,
        text: "Welcome to the demo file",
        fontSize: 28,
        fontFamily: "Arial",
        fontStyle: "bold",
        textDecoration: "underline",
        fill: "#111827",
      },
    ],
  };

  const canvasB = {
    version: 1,
    background: "#f1f5f9",
    objects: [
      {
        id: uuidv4(),
        type: "circle",
        x: 400,
        y: 280,
        radius: 90,
        fill: "#f97316",
        stroke: "#9a3412",
        strokeWidth: 3,
      },
    ],
  };

  await DesignFile.create([
    {
      projectId: project._id,
      name: "Brand hero",
      templateType: "blank",
      width: 800,
      height: 600,
      background: "#ffffff",
      canvasState: canvasA,
      lockedByUserId: null,
      lockedByName: null,
      lockAcquiredAt: null,
    },
    {
      projectId: project._id,
      name: "Social snippet",
      templateType: "social-post",
      width: 1080,
      height: 1080,
      background: "#f8fafc",
      canvasState: canvasB,
      lockedByUserId: null,
      lockedByName: null,
      lockAcquiredAt: null,
    },
  ]);

  console.log("Seed complete.");
  console.log("Demo users (password: demo123):");
  console.log("  alice@demo.local (owner)");
  console.log("  bob@demo.local (collaborator)");
  console.log(`Project: ${project.name} (${String(project._id)})`);
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
