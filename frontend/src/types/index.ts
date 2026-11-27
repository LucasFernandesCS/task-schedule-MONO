export const labels = {
  TODO: "A fazer",
  IN_PROGRESS: "Em andamento",
  DONE: "Concluída",
};
export type Status = keyof typeof labels;
export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: Status;
  dueAt: string | null;
  overdue: boolean;
  creatorId: string;
  assigneeId: string | null;
}
export interface Session {
  token: string;
  expiresAt: string;
  email: string;
}
export type Action = "create" | "edit" | "view" | "assign" | "delete";
