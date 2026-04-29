import { http } from "./http";
import type { AuthResponse, AuthUser } from "../types/auth";

export async function signup(payload: { email: string; password: string }) {
  const { data } = await http.post<AuthResponse>("/auth/signup", payload);
  return data;
}

export async function login(payload: { email: string; password: string }) {
  const { data } = await http.post<AuthResponse>("/auth/login", payload);
  return data;
}

export async function getMe() {
  const { data } = await http.get<{ user: AuthUser }>("/auth/me");
  return data.user;
}
