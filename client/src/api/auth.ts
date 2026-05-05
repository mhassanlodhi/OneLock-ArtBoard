import { http } from "./http";
import type { AuthUser } from "../types/user";

export async function signup(payload: { name: string; email: string; password: string }): Promise<{
  token: string;
  user: AuthUser;
}> {
  const { data } = await http.post("/api/auth/signup", payload);
  return data;
}

export async function login(payload: { email: string; password: string }): Promise<{
  token: string;
  user: AuthUser;
}> {
  const { data } = await http.post("/api/auth/login", payload);
  return data;
}

export async function googleAuth(idToken: string): Promise<{ token: string; user: AuthUser }> {
  const { data } = await http.post("/api/auth/google", { idToken });
  return data;
}

export async function me(): Promise<{ user: AuthUser }> {
  const { data } = await http.get("/api/auth/me");
  return data;
}
