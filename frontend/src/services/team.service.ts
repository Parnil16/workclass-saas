import { http } from "./http";
import type { Team } from "../types/domain";

export async function getTeams() {
  const { data } = await http.get<{ teams: Team[] }>("/teams");
  return data.teams;
}

export async function createTeam(payload: { name: string; description?: string }) {
  const { data } = await http.post<{ team: Team }>("/teams", payload);
  return data.team;
}

export async function addMember(teamId: string, payload: { email: string }) {
  const { data } = await http.post<{ membership: { id: string; teamId: string; userId: string; joinedAt: string } }>(
    `/teams/${teamId}/members`,
    payload
  );
  return data.membership;
}

export async function getMembers(teamId: string) {
  const { data } = await http.get<{ members: any[] }>(`/teams/${teamId}/members`);
  return data.members;
}

export async function removeMember(teamId: string, userId: string) {
  const { data } = await http.delete(`/teams/${teamId}/members/${userId}`);
  return data;
}

export async function updateMemberRole(teamId: string, userId: string, payload: { role?: "ADMIN" | "EMPLOYEE"; roleTitle?: string | null }) {
  const { data } = await http.put(`/teams/${teamId}/members/${userId}`, payload);
  return data;
}
