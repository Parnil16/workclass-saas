import { http } from "./http";

export type Announcement = {
  id: string;
  teamId: string;
  authorId: string;
  content: string;
  createdAt: string;
};

export async function createAnnouncement(teamId: string, content: string) {
  const { data } = await http.post<{ announcement: Announcement }>(`/announcements/${teamId}`, { content });
  return data.announcement;
}

export async function listTeamAnnouncements(teamId: string) {
  const { data } = await http.get<{ announcements: Announcement[] }>(`/announcements/${teamId}`);
  return data.announcements;
}
