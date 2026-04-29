import { http } from "./http";
import type { AdminSubmission, SubmissionResult } from "../types/domain";

export async function submitTask(
  teamId: string,
  taskId: string,
  payload: {
    contentText?: string;
    fileUrl?: string;
  }
) {
  const { data } = await http.post<{ submission: SubmissionResult }>(
    `/submissions/teams/${teamId}/submissions/${taskId}`,
    payload
  );
  return data.submission;
}

export async function listSubmissions(teamId: string) {
  const { data } = await http.get<{ submissions: AdminSubmission[] }>(`/submissions/teams/${teamId}/submissions`);
  return data.submissions;
}

export async function approveSubmission(teamId: string, submissionId: string) {
  const { data } = await http.patch<{ submission: AdminSubmission }>(
    `/submissions/teams/${teamId}/submissions/${submissionId}/approve`
  );
  return data.submission;
}

export async function rejectSubmission(teamId: string, submissionId: string) {
  const { data } = await http.patch<{ submission: AdminSubmission }>(
    `/submissions/teams/${teamId}/submissions/${submissionId}/reject`
  );
  return data.submission;
}

export async function addSubmissionFeedback(teamId: string, submissionId: string, feedback: string) {
  const { data } = await http.patch<{ submission: AdminSubmission }>(
    `/submissions/teams/${teamId}/submissions/${submissionId}/feedback`,
    {
      feedback,
    }
  );
  return data.submission;
}
