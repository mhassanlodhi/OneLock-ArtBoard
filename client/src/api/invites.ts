import { http } from "./http";
import type { InviteItem } from "../types/api";

export async function listInvites(): Promise<{ invites: InviteItem[] }> {
  const { data } = await http.get("/api/invites");
  return data;
}

export async function acceptInvite(inviteId: string): Promise<{ ok: boolean; projectId: string }> {
  const { data } = await http.post(`/api/invites/${inviteId}/accept`);
  return data;
}
