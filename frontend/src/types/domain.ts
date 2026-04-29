export type Team = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  role: "ADMIN" | "EMPLOYEE";
};

export type Task = {
  id: string;
  teamId: string;
  title: string;
  description: string;
  deadlineAt: string;
};

export type ReviewStatus = "PENDING" | "SUBMITTED" | "APPROVED" | "REJECTED";

export type TaskAssignment = {
  taskMemberId: string;
  status: ReviewStatus;
  submittedAt: string | null;
  task: Task;
};

export type SubmissionResult = {
  taskMemberId: string;
  status: ReviewStatus;
  submittedAt: string;
  submission: {
    id: string;
    taskMemberId: string;
    status: ReviewStatus;
    feedback: string | null;
    contentText: string | null;
    fileUrl: string | null;
    submittedAt: string;
  };
};

export type AdminSubmission = {
  id: string;
  taskMemberId: string;
  status: ReviewStatus;
  feedback: string | null;
  contentText: string | null;
  fileUrl: string | null;
  submittedAt: string;
  taskMember: {
    id: string;
    status: ReviewStatus;
    submittedAt: string | null;
    user: {
      id: string;
      email: string;
    };
    task: {
      id: string;
      title: string;
      teamId: string;
    };
  };
};
