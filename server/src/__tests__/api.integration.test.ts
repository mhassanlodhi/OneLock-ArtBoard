import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import type { Express } from "express";

describe("Collaborative Graphics API", () => {
  let mongo: MongoMemoryServer;
  let app: Express;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    app = createApp();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongo.stop();
  });

  beforeEach(async () => {
    const cols = mongoose.connection.collections;
    for (const key of Object.keys(cols)) {
      await cols[key].deleteMany({});
    }
  });

  it("POST /api/auth/signup creates user and returns JWT", async () => {
    const res = await request(app).post("/api/auth/signup").send({
      name: "Alice",
      email: "alice@example.com",
      password: "password1",
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe("alice@example.com");
  });

  it("POST /api/auth/signup rejects duplicate email", async () => {
    await request(app).post("/api/auth/signup").send({
      name: "A",
      email: "dup@example.com",
      password: "password1",
    });
    const res = await request(app).post("/api/auth/signup").send({
      name: "B",
      email: "dup@example.com",
      password: "password2",
    });
    expect(res.status).toBe(409);
  });

  it("POST /api/projects works without Mongo replica set (no multi-doc transaction)", async () => {
    const signup = await request(app).post("/api/auth/signup").send({
      name: "Owner",
      email: "owner@example.com",
      password: "password1",
    });
    expect(signup.status).toBe(201);
    const token = signup.body.token as string;

    const res = await request(app).post("/api/projects").set("Authorization", `Bearer ${token}`).send({ name: "Course Demo" });

    expect(res.status).toBe(201);
    expect(res.body.project.name).toBe("Course Demo");
    expect(res.body.project.id).toBeTruthy();
  });

  it("POST /api/files/:id/lock/acquire denies second user while first holds lock", async () => {
    const u1 = await request(app).post("/api/auth/signup").send({
      name: "U1",
      email: "u1@example.com",
      password: "password1",
    });
    const u2 = await request(app).post("/api/auth/signup").send({
      name: "U2",
      email: "u2@example.com",
      password: "password1",
    });
    const t1 = u1.body.token as string;
    const t2 = u2.body.token as string;

    const proj = await request(app).post("/api/projects").set("Authorization", `Bearer ${t1}`).send({ name: "Shared" });
    const projectId = proj.body.project.id as string;

    const inv = await request(app).post(`/api/projects/${projectId}/invite`).set("Authorization", `Bearer ${t1}`).send({ email: "u2@example.com" });
    expect(inv.status).toBe(201);

    const invites = await request(app).get("/api/invites").set("Authorization", `Bearer ${t2}`).send();
    expect(invites.status).toBe(200);
    expect(invites.body.invites.length).toBe(1);
    const inviteId = invites.body.invites[0].id as string;

    const acc = await request(app).post(`/api/invites/${inviteId}/accept`).set("Authorization", `Bearer ${t2}`).send();
    expect(acc.status).toBe(200);

    const fileRes = await request(app)
      .post(`/api/projects/${projectId}/files`)
      .set("Authorization", `Bearer ${t1}`)
      .send({ name: "Design", templateType: "blank" });
    expect(fileRes.status).toBe(201);
    const fileId = fileRes.body.file.id as string;

    const a1 = await request(app).post(`/api/files/${fileId}/lock/acquire`).set("Authorization", `Bearer ${t1}`).send();
    expect(a1.status).toBe(200);

    const a2 = await request(app).post(`/api/files/${fileId}/lock/acquire`).set("Authorization", `Bearer ${t2}`).send();
    expect(a2.status).toBe(409);
    expect(a2.body.error).toMatch(/locked/i);
  });
});
