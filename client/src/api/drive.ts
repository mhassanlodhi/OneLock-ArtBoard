import { http } from "./http";

export async function getDriveStatus(): Promise<{ connected: boolean }> {
  const { data } = await http.get<{ connected: boolean }>("/api/drive/status");
  return data;
}

export async function getDriveOAuthUrl(): Promise<{ url: string }> {
  const { data } = await http.post<{ url: string }>("/api/drive/oauth/url");
  return data;
}

export async function disconnectDrive(): Promise<void> {
  await http.delete("/api/drive/disconnect");
}
