import { http } from "./http";
import type { Task, TaskAssignment } from "../types/domain";

export async function createTask(
  teamId: string,
  payload: { title: string; description: string; deadlineAt: string; assigneeIds?: string[] }
) {
  const { data } = await http.post<{ task: Task }>(`/tasks/teams/${teamId}/tasks`, payload);
  return data.task;
}

export async function getMyTasks(teamId: string, status?: "pending" | "completed") {
  const { data } = await http.get<{ tasks: TaskAssignment[] }>(`/tasks/teams/${teamId}/tasks`, {
    params: status ? { status } : undefined,
  });
  return data.tasks;
}

export async function getTaskById(taskId: string) {
  try {
    const { data } = await http.get<{ task: TaskAssignment }>(`/tasks/${taskId}`);
    return data.task;
  } catch (error) {
    throw error;
  }
}
